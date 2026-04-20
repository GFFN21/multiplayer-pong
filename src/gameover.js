/**
 * GAME OVER STATE
 * 
 * Displayed when a match concludes. Now refactored to use HTML/CSS UI.
 */

export class GameOverState {
    constructor(stateMachine, canvas, networkManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.networkManager = networkManager;
        
        // UI Elements
        this.screen = document.getElementById('gameover-screen');
        this.winnerText = document.getElementById('winner-text');
        this.restartBtn = document.getElementById('restart-btn');

        this.setupListeners();
    }

    setupListeners() {
        this.restartBtn.onclick = () => {
            this.networkManager.send({ type: 'restart' });
            this.stateMachine.change('menu');
        };
    }

    handleNetworkMessage(data) {
        if (data.type === 'restart') {
            this.stateMachine.change('menu');
        }
    }

    enter(params) {
        this.screen.classList.remove('hidden');
        if (params && params.winner) {
            this.winnerText.textContent = `Winner: ${params.winner}`;
        }
    }

    exit() {
        this.screen.classList.add('hidden');
    }

    handleInput(e) {
        // Handled by DOM listeners
    }

    draw(ctx) {
        // Clear background
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
}
