/**
 * TRAINING GROUND STATE
 * 
 * An isolated solo mode where the player controls both paddles locally.
 * This is useful for practicing and testing new game physics or features.
 * Features:
 * 1. Single-player controls for BOTH paddles.
 * 2. Independent game loop (no networking).
 * 3. Identical physics and scoring to the main game.
 */

import { Ball, Paddle } from './components.js';
import { InputManager } from './input.js';

export class TrainingState {
    constructor(stateMachine, canvas) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        
        // Component initialization
        this.paddleWidth = 10;
        this.paddleHeight = 80;
        this.ballSize = 10;
        
        this.input = new InputManager(canvas);
        
        this.leftPaddle = new Paddle(
            10, 
            (canvas.height - this.paddleHeight) / 2, 
            this.paddleWidth, 
            this.paddleHeight, 
            canvas.height
        );
        
        this.rightPaddle = new Paddle(
            canvas.width - this.paddleWidth - 10, 
            (canvas.height - this.paddleHeight) / 2, 
            this.paddleWidth, 
            this.paddleHeight, 
            canvas.height
        );
        
        this.ball = new Ball(canvas.width, canvas.height, this.ballSize);
        
        this.leftScore = 0;
        this.rightScore = 0;
        this.winningScore = 5;
    }

    enter() {
        this.leftScore = 0;
        this.rightScore = 0;
        this.ball.reset();
        this.input.init();
    }

    exit() {
        this.input.destroy();
    }

    handleInput(e) {
        // InputManager handles mousemove internally.
        // We override this to handle 'click' (restarts etc if needed).
    }

    update(dt) {
        const targetY = this.input.getTargetY();
        
        // Single player controls both paddles simultaneously
        this.leftPaddle.update(targetY);
        this.rightPaddle.update(targetY);

        this.ball.update(dt, this.leftPaddle, this.rightPaddle, (side) => {
            if (side === 'left') {
                this.leftScore++;
            } else {
                this.rightScore++;
            }

            // Check for game over
            if (this.leftScore >= this.winningScore || this.rightScore >= this.winningScore) {
                const winner = this.leftScore >= this.winningScore ? 'Player Left' : 'Player Right';
                this.stateMachine.change('gameover', { winner: winner + ' (Solo)' });
            }
        });
    }

    draw(ctx) {
        // Clear background
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw components
        this.leftPaddle.draw(ctx);
        this.rightPaddle.draw(ctx);
        this.ball.draw(ctx);

        // Center line
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(this.canvas.width / 2, 0);
        ctx.lineTo(this.canvas.width / 2, this.canvas.height);
        ctx.strokeStyle = '#fff';
        ctx.stroke();

        // Scores and UI
        ctx.fillStyle = '#fff';
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Solo Training`, this.canvas.width / 2, 30);
        ctx.fillText(this.leftScore, this.canvas.width / 4, 60);
        ctx.fillText(this.rightScore, 3 * this.canvas.width / 4, 60);
    }
}
