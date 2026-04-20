/**
 * GAMEPLAY STATE (V2 - AUTHORITATIVE)
 * 
 * Refactored to work with the Authoritative Python Server.
 * Key responsibilities:
 * 1. Input Prediction: Sends paddle position to the server instantly.
 * 2. Server Reconciliation: Updates game state (ball, scores) based on server broadcast.
 * 3. Stats Integration: Rewards coins locally when the server reports a score increase.
 */

import { Ball, Paddle } from './components.js';
import { InputManager } from './input.js';

export class GameplayState {
    constructor(stateMachine, canvas, networkManager, statsManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.networkManager = networkManager;
        this.statsManager = statsManager;
        
        this.paddleWidth = 10;
        this.ballSize = 10;
        this.input = new InputManager(canvas);
        
        this.reset();
    }

    reset() {
        // Local visual representations
        this.leftPaddle = new Paddle(10, 160, this.paddleWidth, 80, this.canvas.height);
        this.rightPaddle = new Paddle(this.canvas.width - 20, 160, this.paddleWidth, 80, this.canvas.height);
        this.ball = new Ball(this.canvas.width, this.canvas.height, this.ballSize);

        this.gameStatus = 'waiting'; 
        this.leftScore = 0;
        this.rightScore = 0;
        
        this.localName = this.networkManager.playerName || 'Me';
        this.remoteName = 'Opponent';
    }

    enter() {
        this.reset();
        this.input.init();
        
        // Connect and Join session
        const stats = {
            height: this.statsManager.getPaddleHeight(),
            power: this.statsManager.getPaddlePower()
        };
        
        // Use the new WebSocket-based join
        this.networkManager.hostSession(this.networkManager.sessionId || 'default', stats);
    }

    exit() {
        this.input.destroy();
    }

    handleNetworkMessage(data) {
        if (data.type === 'state') {
            // sync ball
            this.ball.x = data.ball.x;
            this.ball.y = data.ball.y;
            
            // sync scores
            if (this.networkManager.role === 'host') {
                if (data.scores.left > this.leftScore) this.statsManager.addCoins(10);
            } else {
                if (data.scores.right > this.rightScore) this.statsManager.addCoins(10);
            }
            
            this.leftScore = data.scores.left;
            this.rightScore = data.scores.right;
            this.gameStatus = data.status;

            // sync remote paddle
            if (this.networkManager.role === 'host') {
                if (data.joiner_y !== undefined) this.rightPaddle.y = data.joiner_y;
            } else {
                if (data.host_y !== undefined) this.leftPaddle.y = data.host_y;
            }
        } else if (data.type === 'gameover') {
            this.stateMachine.change('gameover', { winner: data.winner });
        }
    }

    update(dt) {
        const targetY = this.input.getTargetY();

        // Client-Side Prediction: Move our paddle locally instantly
        if (this.networkManager.role === 'host') {
            this.leftPaddle.update(targetY);
        } else {
            this.rightPaddle.update(targetY);
        }

        // Send input to authoritative server
        this.networkManager.send({
            type: 'input',
            y: targetY
        });

        // Ball physics are now done by the server! 
        // We just wait for the 'state' message to update this.ball
    }

    draw(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.leftPaddle.draw(ctx);
        this.rightPaddle.draw(ctx);

        if (this.gameStatus === 'playing') {
            this.ball.draw(ctx);
        }

        // Net line
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(this.canvas.width / 2, 0);
        ctx.lineTo(this.canvas.width / 2, this.canvas.height);
        ctx.strokeStyle = '#fff';
        ctx.stroke();

        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';

        // Display names and scores based on role
        if (this.networkManager.role === 'host') {
            ctx.fillText(`${this.localName}: ${this.leftScore}`, this.canvas.width / 4, 40);
            ctx.fillText(`${this.remoteName}: ${this.rightScore}`, 3 * this.canvas.width / 4, 40);
        } else {
            ctx.fillText(`${this.remoteName}: ${this.leftScore}`, this.canvas.width / 4, 40);
            ctx.fillText(`${this.localName}: ${this.rightScore}`, 3 * this.canvas.width / 4, 40);
        }

        if (this.gameStatus === 'waiting') {
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            ctx.fillStyle = '#fff';
            ctx.fillText('Waiting for Opponent...', this.canvas.width / 2, this.canvas.height / 2);
        }
    }
}
