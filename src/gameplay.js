/**
 * GAMEPLAY STATE
 * 
 * This is the core engine of the match. It handles:
 * 1. Role-based logic: The 'Host' calculates physics and ball movement, 
 *    while the 'Joiner' acts as a client that renders the host's data.
 * 2. Ball Physics: Rebound angles, speed increments on hit, and boundary collisions (via Ball component).
 * 3. Network Sync: Broadcasts state via the NetworkManager and updates based on remote input.
 * 4. Handshake: Manages the "Ready" state and the 3..2..1 countdown.
 */

import { Ball, Paddle } from './components.js';
import { InputManager } from './input.js';

export class GameplayState {
    constructor(stateMachine, canvas, networkManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.networkManager = networkManager;
        
        // Component initialization
        this.paddleWidth = 10;
        this.paddleHeight = 80;
        this.ballSize = 10;
        this.winningScore = 5;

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

        // Sync state
        this.gameStatus = 'waiting'; 
        this.countdownValue = 3;
        this.countdownTimer = 0;
        this.peerReady = false;
        this.selfReady = false;

        // Player names
        this.localName = this.networkManager.playerName || 'Me';
        this.remoteName = 'Opponent';

        this.leftScore = 0;
        this.rightScore = 0;
    }

    reset() {
        this.leftPaddle.y = (this.canvas.height - this.paddleHeight) / 2;
        this.rightPaddle.y = (this.canvas.height - this.paddleHeight) / 2;
        this.ball.reset();

        this.leftScore = 0;
        this.rightScore = 0;
        
        this.gameStatus = 'waiting';
        this.countdownValue = 3;
        this.peerReady = false;
        this.selfReady = false;
    }

    enter() {
        this.reset();
        this.selfReady = true;
        this.input.init();
        this.networkManager.send({ 
            type: 'ready', 
            name: this.localName 
        });
        this.checkStart();
    }

    exit() {
        this.input.destroy();
    }

    checkStart() {
        if (this.selfReady && this.peerReady && this.gameStatus === 'waiting') {
            this.gameStatus = 'countdown';
            this.countdownTimer = 0;
            this.countdownValue = 3;
        }
    }

    handleNetworkMessage(data) {
        if (this.networkManager.role === 'host') {
            if (data.type === 'ready') {
                this.peerReady = true;
                this.remoteName = data.name || 'Opponent';
                this.checkStart();
            } else if (data.type === 'input') {
                // Host updates the right paddle based on client input
                this.rightPaddle.y = data.paddleY;
            }
        } else {
            if (data.type === 'ready') {
                this.peerReady = true;
                this.remoteName = data.name || 'Opponent';
                this.checkStart();
            } else if (data.type === 'sync') {
                // Joiner syncs entirely with the host
                this.ball.x = data.ballX;
                this.ball.y = data.ballY;
                this.leftPaddle.y = data.leftPaddleY;
                this.leftScore = data.leftScore;
                this.rightScore = data.rightScore;
                this.gameStatus = data.gameStatus;
                this.countdownValue = data.countdownValue;
                this.remoteName = data.hostName || this.remoteName;
            } else if (data.type === 'gameover') {
                this.stateMachine.change('gameover', { winner: data.winner });
            }
        }
    }

    handleInput(e) {
        // InputManager handles mousemove internally.
        // We just need to trigger the input sync if we are the joiner.
    }

    update(dt) {
        if (this.gameStatus === 'countdown') {
            this.countdownTimer += dt;
            if (this.countdownTimer >= 1) {
                this.countdownTimer = 0;
                this.countdownValue--;
                if (this.countdownValue <= 0) {
                    this.gameStatus = 'playing';
                    if (this.networkManager.role === 'host') this.ball.reset();
                }
            }
        }

        const targetY = this.input.getTargetY();

        if (this.networkManager.role === 'host') {
            // Local paddle control
            this.leftPaddle.update(targetY);

            if (this.gameStatus === 'playing') {
                this.ball.update(dt, this.leftPaddle, this.rightPaddle, (side) => {
                    if (side === 'left') {
                        this.leftScore++;
                    } else {
                        this.rightScore++;
                    }

                    // Check for game over
                    if (this.leftScore >= this.winningScore || this.rightScore >= this.winningScore) {
                        const winner = this.leftScore >= this.winningScore ? this.localName : this.remoteName;
                        this.networkManager.send({ type: 'gameover', winner });
                        this.stateMachine.change('gameover', { winner });
                    }
                });
            }

            // Sync everyone
            this.networkManager.send({
                type: 'sync',
                ballX: this.ball.x,
                ballY: this.ball.y,
                leftPaddleY: this.leftPaddle.y,
                leftScore: this.leftScore,
                rightScore: this.rightScore,
                gameStatus: this.gameStatus,
                countdownValue: this.countdownValue,
                hostName: this.localName
            });

        } else {
            // Joiner paddle control
            this.rightPaddle.update(targetY);
            
            // Send local paddle Y to host
            this.networkManager.send({ 
                type: 'input', 
                paddleY: this.rightPaddle.y 
            });
        }
    }

    draw(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw components
        this.leftPaddle.draw(ctx);
        this.rightPaddle.draw(ctx);

        if (this.gameStatus === 'playing') {
            this.ball.draw(ctx);
        }

        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(this.canvas.width / 2, 0);
        ctx.lineTo(this.canvas.width / 2, this.canvas.height);
        ctx.strokeStyle = '#fff';
        ctx.stroke();

        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';

        // Draw names based on role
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
            ctx.fillText('Waiting for Peer...', this.canvas.width / 2, this.canvas.height / 2);
        } else if (this.gameStatus === 'countdown') {
            ctx.fillStyle = '#fff';
            ctx.font = '72px sans-serif';
            ctx.fillText(this.countdownValue, this.canvas.width / 2, this.canvas.height / 2);
        }
    }
}
