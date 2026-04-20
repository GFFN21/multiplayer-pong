/**
 * GAMEPLAY STATE
 * 
 * This is the core engine of the match. It handles:
 * 1. Role-based logic: The 'Host' calculates physics and ball movement.
 * 2. Component Integration: Uses modular Ball and Paddle objects.
 * 3. Stats Integration: Uses StatsManager to apply paddle size upgrades and reward coins.
 * 4. Upgrade Sync: Exchanges paddle heights during the handshake.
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
        this.winningScore = 5;

        this.input = new InputManager(canvas);
        
        // Initial defaults
        const baseHeight = 80;
        this.localPaddleHeight = this.statsManager.getPaddleHeight();
        this.remotePaddleHeight = baseHeight;

        this.reset();
    }

    reset() {
        this.leftPaddleHeight = this.networkManager.role === 'host' ? this.localPaddleHeight : this.remotePaddleHeight;
        this.rightPaddleHeight = this.networkManager.role === 'host' ? this.remotePaddleHeight : this.localPaddleHeight;

        this.leftPaddle = new Paddle(
            10, 
            (this.canvas.height - this.leftPaddleHeight) / 2, 
            this.paddleWidth, 
            this.leftPaddleHeight, 
            this.canvas.height
        );
        
        this.rightPaddle = new Paddle(
            this.canvas.width - this.paddleWidth - 10, 
            (this.canvas.height - this.rightPaddleHeight) / 2, 
            this.paddleWidth, 
            this.rightPaddleHeight, 
            this.canvas.height
        );
        
        this.ball = new Ball(this.canvas.width, this.canvas.height, this.ballSize);

        this.gameStatus = 'waiting'; 
        this.countdownValue = 3;
        this.countdownTimer = 0;
        this.peerReady = false;
        this.selfReady = false;

        this.localName = this.networkManager.playerName || 'Me';
        this.remoteName = 'Opponent';

        this.leftScore = 0;
        this.rightScore = 0;
    }

    enter() {
        this.reset();
        this.selfReady = true;
        this.input.init();
        this.networkManager.send({ 
            type: 'ready', 
            name: this.localName,
            paddleHeight: this.localPaddleHeight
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
                this.remotePaddleHeight = data.paddleHeight || 80;
                // Re-init the right paddle with the peer's actual height
                this.rightPaddle.height = this.remotePaddleHeight;
                this.checkStart();
            } else if (data.type === 'input') {
                this.rightPaddle.y = data.paddleY;
            }
        } else {
            if (data.type === 'ready') {
                this.peerReady = true;
                this.remoteName = data.name || 'Opponent';
                this.remotePaddleHeight = data.paddleHeight || 80;
                // Joiner's "left" paddle is the remote host
                this.leftPaddle.height = this.remotePaddleHeight;
                this.checkStart();
            } else if (data.type === 'sync') {
                // Check if our score increased to reward coins locally
                if (data.rightScore > this.rightScore) {
                    this.statsManager.addCoins(10);
                }

                this.ball.x = data.ballX;
                this.ball.y = data.ballY;
                this.leftPaddle.y = data.leftPaddleY;
                this.leftPaddle.height = data.leftPaddleHeight; // Ensure height match
                this.rightPaddle.height = data.rightPaddleHeight;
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
            this.leftPaddle.update(targetY);

            if (this.gameStatus === 'playing') {
                this.ball.update(dt, this.leftPaddle, this.rightPaddle, (side) => {
                    if (side === 'left') {
                        this.leftScore++;
                        this.statsManager.addCoins(10); // Reward for scoring
                    } else {
                        this.rightScore++;
                        // The remote player scored, no local coin reward for host
                    }

                    if (this.leftScore >= this.winningScore || this.rightScore >= this.winningScore) {
                        const winner = this.leftScore >= this.winningScore ? this.localName : this.remoteName;
                        this.networkManager.send({ type: 'gameover', winner });
                        this.stateMachine.change('gameover', { winner });
                    }
                });
            }

            this.networkManager.send({
                type: 'sync',
                ballX: this.ball.x,
                ballY: this.ball.y,
                leftPaddleY: this.leftPaddle.y,
                leftPaddleHeight: this.leftPaddle.height,
                rightPaddleHeight: this.rightPaddle.height,
                leftScore: this.leftScore,
                rightScore: this.rightScore,
                gameStatus: this.gameStatus,
                countdownValue: this.countdownValue,
                hostName: this.localName
            });

        } else {
            this.rightPaddle.update(targetY);
            this.networkManager.send({ 
                type: 'input', 
                paddleY: this.rightPaddle.y 
            });
            // If the joiner scores, they get coins? 
            // In the current p2p architecture, the Host is authoritative.
            // I'll add logic to detect when our score increases from the sync signal.
        }
    }

    draw(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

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
