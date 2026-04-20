"""
AUTHORITATIVE PONG SERVER (V1)

This server manages multiple game sessions via WebSockets.
Key Responsibilities:
1. Authoritative Physics: All ball bounces and scores are calculated here.
2. Sub-stepping: Runs physics at 240Hz (4 steps per 60Hz tick) to prevent tunneling.
3. State Broadcasting: Sends the 'Source of Truth' to both clients in a room.
"""

import asyncio
import json
import uuid
import time
import websockets
import os

# Game Constants
CANVAS_WIDTH = 800
CANVAS_HEIGHT = 400
PADDLE_WIDTH = 10
BALL_SIZE = 10
TICK_RATE = 60  # State updates per second
SUB_STEPS = 4   # Physics steps per tick (effectively 240Hz)

class GameSession:
    def __init__(self, session_id):
        self.session_id = session_id
        self.players = []  # List of websocket connections
        self.player_data = {} # { websocket: { name, paddle_y, paddle_height, paddle_power, role } }
        
        # Ball State
        self.ball_x = CANVAS_WIDTH / 2
        self.ball_y = CANVAS_HEIGHT / 2
        self.ball_dx = 400
        self.ball_dy = 400
        self.ball_speed = 400
        
        # Scores
        self.scores = {"left": 0, "right": 0}
        self.game_status = "waiting"
        self.reset_ball()

    def reset_ball(self):
        self.ball_x = CANVAS_WIDTH / 2
        self.ball_y = CANVAS_HEIGHT / 2
        self.ball_speed = 400
        import random
        # Random initial direction
        self.ball_dx = self.ball_speed if random.random() > 0.5 else -self.ball_speed
        self.ball_dy = self.ball_speed if random.random() > 0.5 else -self.ball_speed

    def update_physics(self, dt):
        """
        Runs physics sub-steps to prevent ball tunneling.
        """
        step_dt = dt / SUB_STEPS
        for _ in range(SUB_STEPS):
            self.step_physics(step_dt)

    def step_physics(self, dt):
        if self.game_status != "playing":
            return

        self.ball_x += self.ball_dx * dt
        self.ball_y += self.ball_dy * dt

        # Wall Collision (Top/Bottom)
        if self.ball_y <= 0:
            self.ball_y = 0
            self.ball_dy *= -1
        elif self.ball_y + BALL_SIZE >= CANVAS_HEIGHT:
            self.ball_y = CANVAS_HEIGHT - BALL_SIZE
            self.ball_dy *= -1

        # Paddle Collisions
        # We find identifying left/right players in the session
        left_player = next((p for p in self.player_data.values() if p['role'] == 'host'), None)
        right_player = next((p for p in self.player_data.values() if p['role'] == 'joiner'), None)

        if not left_player or not right_player:
            return

        # Left Paddle Collision
        if self.ball_x <= 10 + PADDLE_WIDTH and self.ball_x + BALL_SIZE >= 10:
            if self.ball_y + BALL_SIZE >= left_player['y'] and self.ball_y <= left_player['y'] + left_player['height']:
                self.ball_speed *= left_player['power']
                self.ball_dx = self.ball_speed
                self.ball_x = 10 + PADDLE_WIDTH + 1
                # Angle correction
                hit_pos = (self.ball_y + BALL_SIZE / 2) - (left_player['y'] + left_player['height'] / 2)
                self.ball_dy = (hit_pos / (left_player['height'] / 2)) * self.ball_speed * 0.8

        # Right Paddle Collision
        right_paddle_x = CANVAS_WIDTH - PADDLE_WIDTH - 10
        if self.ball_x + BALL_SIZE >= right_paddle_x and self.ball_x <= right_paddle_x + PADDLE_WIDTH:
            if self.ball_y + BALL_SIZE >= right_player['y'] and self.ball_y <= right_player['y'] + right_player['height']:
                self.ball_speed *= right_player['power']
                self.ball_dx = -self.ball_speed
                self.ball_x = right_paddle_x - BALL_SIZE - 1
                # Angle correction
                hit_pos = (self.ball_y + BALL_SIZE / 2) - (right_player['y'] + right_player['height'] / 2)
                self.ball_dy = (hit_pos / (right_player['height'] / 2)) * self.ball_speed * 0.8

        # Scoring
        if self.ball_x < 0:
            self.scores["right"] += 1
            self.reset_ball()
        elif self.ball_x > CANVAS_WIDTH:
            self.scores["left"] += 1
            self.reset_ball()

sessions = {}

async def game_loop():
    """
    Global loop that pulses updates for all active sessions.
    """
    dt = 1.0 / TICK_RATE
    while True:
        start_time = time.time()
        for session in sessions.values():
            if len(session.players) == 2:
                session.update_physics(dt)
                # Broadcast state
                state = {
                    "type": "state",
                    "ball": {"x": session.ball_x, "y": session.ball_y},
                    "scores": session.scores,
                    "status": session.game_status
                }
                # Attach paddle Ys for sync (though clients predict their own)
                for player_ws, data in session.player_data.items():
                    state[data['role'] + "_y"] = data['y']

                broadcast_msg = json.dumps(state)
                # Task-based send to avoid blocking
                for ws in session.players:
                    asyncio.create_task(ws.send(broadcast_msg))

        elapsed = time.time() - start_time
        await asyncio.sleep(max(0, dt - elapsed))

async def handle_client(websocket):
    client_session = None
    try:
        async for message in websocket:
            data = json.loads(message)
            msg_type = data.get("type")

            if msg_type == "join":
                session_id = data.get("sessionId")
                if not session_id: continue
                
                if session_id not in sessions:
                    sessions[session_id] = GameSession(session_id)
                
                session = sessions[session_id]
                client_session = session
                
                if len(session.players) < 2:
                    role = "host" if len(session.players) == 0 else "joiner"
                    session.players.append(websocket)
                    session.player_data[websocket] = {
                        "name": data.get("name", "Player"),
                        "y": CANVAS_HEIGHT / 2,
                        "height": data.get("paddleHeight", 80),
                        "power": data.get("paddlePower", 1.05),
                        "role": role
                    }
                    await websocket.send(json.dumps({"type": "init", "role": role}))
                    
                    if len(session.players) == 2:
                        session.game_status = "playing"
                else:
                    await websocket.send(json.dumps({"type": "error", "message": "Session full"}))

            elif msg_type == "input":
                if client_session and websocket in client_session.player_data:
                    client_session.player_data[websocket]["y"] = data.get("y", 200)

    finally:
        if client_session:
            if websocket in client_session.players:
                client_session.players.remove(websocket)
            if websocket in client_session.player_data:
                del client_session.player_data[websocket]
            if not client_session.players:
                if client_session.session_id in sessions:
                    del sessions[client_session.session_id]

async def main():
    port = int(os.environ.get("PORT", 8080))
    asyncio.create_task(game_loop())
    async with websockets.serve(handle_client, "0.0.0.0", port):
        print(f"Authoritative Server running on port {port}...")
        await asyncio.Future()  # run forever

if __name__ == "__main__":
    asyncio.run(main())
