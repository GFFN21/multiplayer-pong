# Pong Physics Engine Documentation

This document explains the mathematical and physical logic used to drive the Pong game, implemented primarily in `src/components.js`.

## 1. Frame-Rate Independence (Delta-Time)

To ensure the ball and paddles move at the same speed regardless of whether a player has a 60Hz or 144Hz monitor, we use **Delta-Time (dt)**.

- **Calculation**: In `main.js`, we calculate the time elapsed since the last frame.
- **Application**: All movement is multiplied by `dt`:
  ```javascript
  this.x += this.dx * dt;
  this.y += this.dy * dt;
  ```
This means that an object with a speed of `400` will move exactly 400 pixels in one second, no matter how many times the `update` function is called.

## 2. Ball Movement & Velocity

The ball uses a simple velocity vector system:
- `dx`: Horizontal velocity.
- `dy`: Vertical velocity.
- `currentSpeed`: The absolute magnitude of the velocity.

Upon a score or game start, the ball is reset to the center with a random initial direction.

## 3. Boundary Collisions (Walls)

When the ball hits the top or bottom boundaries of the canvas, we simply invert its vertical direction:
```javascript
if (this.y <= 0 || this.y + this.size >= this.canvasHeight) {
    this.dy *= -1;
}
```
We also "snap" the ball to the edge to prevent it from getting stuck inside the wall if multiple collisions are detected in a single frame.

## 4. Paddle Collisions & Dynamic Rebounds

Collisions with paddles are the most complex part of the physics engine.

### A. Simple Bounce
When a collision is detected, `dx` is inverted to send the ball back toward the opponent.

### B. Speed Scaling
To increase difficulty as the rally continues, the ball speed increases by a factor of **1.05x (5%)** every time it hits a paddle:
```javascript
this.currentSpeed *= this.speedIncrement;
```

### C. Dynamic Return Angle
Instead of a simple "perfect mirror" bounce, the return angle depends on **where** the ball hits the paddle:
- **Hit the center**: The ball returns mostly horizontal.
- **Hit the edges**: The ball returns at a sharper vertical angle.

**The Formula:**
```javascript
const hitPos = (this.ballY + this.ballSize / 2) - (paddleY + paddleHeight / 2);
this.dy = (hitPos / (paddleHeight / 2)) * this.currentSpeed * 0.8;
```
1. We find the relative distance of the hit from the paddle's center (`hitPos`).
2. We normalize this distance (-1 to 1).
3. We multiply by 80% of the current speed to determine the new `dy`.

## 5. Collision Masking & Snapping

To prevent the ball from "filtering" through a paddle if the frame rate drops or the speed gets too high, we implement **snapping**:
```javascript
this.x = leftPaddle.x + leftPaddle.width + 1; // Snaps ball to the front of the paddle
```
This ensures that the ball is moved outside the collision volume immediately after a hit is detected.

## 6. Scoring Logic

Scoring is handled by checking if the ball's X position has passed the canvas boundaries:
- `x < 0`: Point for the Right player.
- `x > canvasWidth`: Point for the Left player.

After a score, the `reset()` function is called, returning the ball to the center and resetting its speed to the base value.
