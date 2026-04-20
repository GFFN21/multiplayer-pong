/**
 * GAMEPLAY STATE
 * 
 * This is the core engine of the match. It handles:
 * 1. Role-based logic: The 'Host' calculates physics and ball movement, 
 *    while the 'Joiner' acts as a client that renders the host's data.
 * 2. Ball Physics: Rebound angles, speed increments on hit, and boundary collisions.
 * 3. Network Sync: Broadcasts state via the NetworkManager and updates based on remote input.
 * 4. Handshake: Manages the "Ready" state and the 3..2..1 countdown.
 */

export class GameplayState {
    constructor(stateMachine, canvas, networkManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.networkManager = networkManager;
        
        // Game constants
        this.paddleWidth = 10;
        this.paddleHeight = 80;
        this.ballSize = 10;
        this.initialBallSpeed = 400;
        this.speedIncrement = 1.05;
        this.winningScore = 5;

        // Sync state
        this.gameStatus = 'waiting'; 
        this.countdownValue = 3;
        this.countdownTimer = 0;
        this.peerReady = false;
        this.selfReady = false;

        // Player names
        this.localName = this.networkManager.playerName || 'Me';
        this.remoteName = 'Opponent';

        this.reset();
    }

    reset() {
        this.leftPaddleY = (this.canvas.height - this.paddleHeight) / 2;
        this.rightPaddleY = (this.canvas.height - this.paddleHeight) / 2;

        this.ballX = this.canvas.width / 2;
        this.ballY = this.canvas.height / 2;
        this.currentBallSpeed = this.initialBallSpeed;
        this.ballDX = this.currentBallSpeed;
        this.ballDY = this.currentBallSpeed;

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
        this.networkManager.send({ 
            type: 'ready', 
            name: this.localName 
        });
        this.checkStart();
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
                this.rightPaddleY = data.paddleY;
            }
        } else {
            if (data.type === 'ready') {
                this.peerReady = true;
                this.remoteName = data.name || 'Opponent';
                this.checkStart();
            } else if (data.type === 'sync') {
                this.ballX = data.ballX;
                this.ballY = data.ballY;
                this.leftPaddleY = data.leftPaddleY;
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
        if (e.type === 'mousemove') {
            const rect = this.canvas.getBoundingClientRect();
            const mouseY = e.clientY - rect.top;
            const newY = Math.max(0, Math.min(this.canvas.height - this.paddleHeight, mouseY - this.paddleHeight / 2));
            
            if (this.networkManager.role === 'host') {
                this.leftPaddleY = newY;
            } else {
                this.rightPaddleY = newY;
                this.networkManager.send({ type: 'input', paddleY: this.rightPaddleY });
            }
        }
    }

    resetBall() {
        this.ballX = this.canvas.width / 2;
        this.ballY = this.canvas.height / 2;
        this.currentBallSpeed = this.initialBallSpeed; 
        this.ballDX = (Math.random() > 0.5 ? 1 : -1) * this.currentBallSpeed;
        this.ballDY = (Math.random() > 0.5 ? 1 : -1) * this.currentBallSpeed;
    }

    update(dt) {
        if (this.gameStatus === 'countdown') {
            this.countdownTimer += dt;
            if (this.countdownTimer >= 1) {
                this.countdownTimer = 0;
                this.countdownValue--;
                if (this.countdownValue <= 0) {
                    this.gameStatus = 'playing';
                    if (this.networkManager.role === 'host') this.resetBall();
                }
            }
        }

        if (this.networkManager.role !== 'host') return;

        if (this.gameStatus === 'playing') {
            this.ballX += this.ballDX * dt;
            this.ballY += this.ballDY * dt;

            if (this.ballY <= 0 || this.ballY + this.ballSize >= this.canvas.height) {
                this.ballDY *= -1;
            }

            if (this.ballX <= this.paddleWidth + 10) {
                if (this.ballY + this.ballSize >= this.leftPaddleY && this.ballY <= this.leftPaddleY + this.paddleHeight) {
                    this.currentBallSpeed *= this.speedIncrement;
                    this.ballDX = this.currentBallSpeed; 
                    this.ballX = this.paddleWidth + 11;
                    const hitPos = (this.ballY + this.ballSize / 2) - (this.leftPaddleY + this.paddleHeight / 2);
                    this.ballDY = (hitPos / (this.paddleHeight / 2)) * this.currentBallSpeed * 0.8;
                }
            }

            if (this.ballX + this.ballSize >= this.canvas.width - this.paddleWidth - 10) {
                if (this.ballY + this.ballSize >= this.rightPaddleY && this.ballY <= this.rightPaddleY + this.paddleHeight) {
                    this.currentBallSpeed *= this.speedIncrement;
                    this.ballDX = -this.currentBallSpeed; 
                    this.ballX = this.canvas.width - this.paddleWidth - 11 - this.ballSize;
                    const hitPos = (this.ballY + this.ballSize / 2) - (this.rightPaddleY + this.paddleHeight / 2);
                    this.ballDY = (hitPos / (this.paddleHeight / 2)) * this.currentBallSpeed * 0.8;
                }
            }

            if (this.ballX < 0) {
                this.rightScore++;
                if (this.rightScore >= this.winningScore) {
                    const winner = this.remoteName; // Client wins
                    this.networkManager.send({ type: 'gameover', winner });
                    this.stateMachine.change('gameover', { winner });
                } else {
                    this.resetBall();
                }
            } else if (this.ballX > this.canvas.width) {
                this.leftScore++;
                if (this.leftScore >= this.winningScore) {
                    const winner = this.localName; // Host wins
                    this.networkManager.send({ type: 'gameover', winner });
                    this.stateMachine.change('gameover', { winner });
                } else {
                    this.resetBall();
                }
            }
        }

        this.networkManager.send({
            type: 'sync',
            ballX: this.ballX,
            ballY: this.ballY,
            leftPaddleY: this.leftPaddleY,
            leftScore: this.leftScore,
            rightScore: this.rightScore,
            gameStatus: this.gameStatus,
            countdownValue: this.countdownValue,
            hostName: this.localName
        });
    }

    draw(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        ctx.fillStyle = '#fff';
        ctx.fillRect(10, this.leftPaddleY, this.paddleWidth, this.paddleHeight);
        ctx.fillRect(this.canvas.width - this.paddleWidth - 10, this.rightPaddleY, this.paddleWidth, this.paddleHeight);

        if (this.gameStatus === 'playing') {
            ctx.fillRect(this.ballX, this.ballY, this.ballSize, this.ballSize);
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
            ctx.font = '24px sans-serif';
            ctx.fillText('Waiting for Peer...', this.canvas.width / 2, this.canvas.height / 2);
        } else if (this.gameStatus === 'countdown') {
            ctx.fillStyle = '#fff';
            ctx.font = '72px sans-serif';
            ctx.fillText(this.countdownValue, this.canvas.width / 2, this.canvas.height / 2);
        }
    }
}
