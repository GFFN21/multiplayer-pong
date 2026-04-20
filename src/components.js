/**
 * CORE GAME COMPONENTS
 * 
 * This file contains the foundational objects for the Pong game.
 * By using classes for Ball and Paddle, we can easily instantiate and 
 * update them in both Multiplayer and solo Training modes.
 */

export class Paddle {
    constructor(x, y, width, height, canvasHeight, power = 1.05) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.canvasHeight = canvasHeight;
        this.power = power;
    }

    update(targetY) {
        // Clamp position to canvas boundaries
        this.y = Math.max(0, Math.min(this.canvasHeight - this.height, targetY - this.height / 2));
    }

    draw(ctx) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }
}

export class Ball {
    constructor(canvasWidth, canvasHeight, size) {
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.size = size;
        this.reset();
    }

    reset() {
        this.x = this.canvasWidth / 2;
        this.y = this.canvasHeight / 2;
        this.initialSpeed = 400;
        this.currentSpeed = this.initialSpeed;
        this.speedIncrement = 1.05;
        
        // Random initial direction
        this.dx = (Math.random() > 0.5 ? 1 : -1) * this.currentSpeed;
        this.dy = (Math.random() > 0.5 ? 1 : -1) * this.currentSpeed;
    }

    update(dt, leftPaddle, rightPaddle, onScore, onHit) {
        this.x += this.dx * dt;
        this.y += this.dy * dt;

        // Wall collision (Top/Bottom)
        if (this.y <= 0 || this.y + this.size >= this.canvasHeight) {
            this.dy *= -1;
            // Snapping to boundary to prevent getting stuck
            this.y = this.y <= 0 ? 0 : this.canvasHeight - this.size;
        }

        // Paddle collision (Left)
        if (this.x <= leftPaddle.x + leftPaddle.width && this.x + this.size >= leftPaddle.x) {
            if (this.y + this.size >= leftPaddle.y && this.y <= leftPaddle.y + leftPaddle.height) {
                // Use the paddle's own power if available, otherwise default
                const power = leftPaddle.power || 1.05;
                this.currentSpeed *= power;
                this.dx = this.currentSpeed;
                this.x = leftPaddle.x + leftPaddle.width + 1; // Prevent overlap
                
                // Angle based on hit position
                const hitPos = (this.y + this.size / 2) - (leftPaddle.y + leftPaddle.height / 2);
                this.dy = (hitPos / (leftPaddle.height / 2)) * this.currentSpeed * 0.8;
                if (onHit) onHit();
            }
        }

        // Paddle collision (Right)
        if (this.x + this.size >= rightPaddle.x && this.x <= rightPaddle.x + rightPaddle.width) {
            if (this.y + this.size >= rightPaddle.y && this.y <= rightPaddle.y + rightPaddle.height) {
                const power = rightPaddle.power || 1.05;
                this.currentSpeed *= power;
                this.dx = -this.currentSpeed;
                this.x = rightPaddle.x - this.size - 1; // Prevent overlap
                
                // Angle based on hit position
                const hitPos = (this.y + this.size / 2) - (rightPaddle.y + rightPaddle.height / 2);
                this.dy = (hitPos / (rightPaddle.height / 2)) * this.currentSpeed * 0.8;
                if (onHit) onHit();
            }
        }

        // Scoring
        if (this.x < 0) {
            onScore('right');
            this.reset();
        } else if (this.x > this.canvasWidth) {
            onScore('left');
            this.reset();
        }
    }

    draw(ctx) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x, this.y, this.size, this.size);
    }
}
