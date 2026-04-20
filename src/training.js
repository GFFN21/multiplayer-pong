/**
 * TRAINING GROUND STATE
 * 
 * An isolated solo mode where the player controls both paddles locally.
 * Includes integration with the StatsManager to apply persistent upgrades.
 */

import { Ball, Paddle } from './components.js';
import { InputManager } from './input.js';

export class TrainingState {
    constructor(stateMachine, canvas, statsManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.statsManager = statsManager;
        
        // Component initialization
        this.paddleWidth = 10;
        this.ballSize = 10;
        
        this.input = new InputManager(canvas);
        this.reset();
    }

    reset() {
        const paddleHeight = this.statsManager.getPaddleHeight();
        const paddlePower = this.statsManager.getPaddlePower();
        
        this.leftPaddle = new Paddle(
            10, 
            (this.canvas.height - paddleHeight) / 2, 
            this.paddleWidth, 
            paddleHeight, 
            this.canvas.height,
            paddlePower
        );
        
        this.rightPaddle = new Paddle(
            this.canvas.width - this.paddleWidth - 10, 
            (this.canvas.height - paddleHeight) / 2, 
            this.paddleWidth, 
            paddleHeight, 
            this.canvas.height,
            paddlePower
        );
        
        this.ball = new Ball(this.canvas.width, this.canvas.height, this.ballSize);
        
        this.leftScore = 0;
        this.rightScore = 0;
        this.winningScore = 5;
        this.hitCount = 0;
    }

    enter() {
        this.reset();
        this.input.init();
    }

    exit() {
        this.input.destroy();
    }

    handleInput(e) {}

    update(dt) {
        const targetY = this.input.getTargetY();
        this.leftPaddle.update(targetY);
        this.rightPaddle.update(targetY);

        this.ball.update(dt, this.leftPaddle, this.rightPaddle, (side) => {
            this.hitCount = 0; // Reset on score
            if (side === 'left') {
                this.leftScore++;
                this.statsManager.addCoins(10); // Reward for scoring
            } else {
                this.rightScore++;
                this.statsManager.addCoins(10); // Reward for scoring
            }

            if (this.leftScore >= this.winningScore || this.rightScore >= this.winningScore) {
                const winner = this.leftScore >= this.winningScore ? 'Player Left' : 'Player Right';
                this.stateMachine.change('gameover', { winner: winner + ' (Solo)' });
            }
        }, () => {
            this.hitCount++;
        });
    }

    draw(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.leftPaddle.draw(ctx);
        this.rightPaddle.draw(ctx);
        this.ball.draw(ctx);

        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(this.canvas.width / 2, 0);
        ctx.lineTo(this.canvas.width / 2, this.canvas.height);
        ctx.strokeStyle = '#fff';
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Rally Hits: ${this.hitCount}`, this.canvas.width / 2, 30);
        ctx.fillText(this.leftScore, this.canvas.width / 4, 60);
        ctx.fillText(this.rightScore, 3 * this.canvas.width / 4, 60);
    }
}
