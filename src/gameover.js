/**
 * GAME OVER STATE
 * 
 * Displayed when a match concludes. It:
 * 1. Shows the name of the winning player.
 * 2. Provides a 'Restart' option that returns both players to the menu.
 * 3. Handles synchronization so that if one player restarts, both follow.
 */

export class GameOverState {
    constructor(stateMachine, canvas, networkManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.networkManager = networkManager;
        this.winner = '';
    }

    handleNetworkMessage(data) {
        if (data.type === 'restart') {
            this.stateMachine.change('menu');
        }
    }

    enter(params) {
        if (params && params.winner) {
            this.winner = params.winner;
        }
    }

    handleInput(e) {
        if (e.type === 'click') {
            this.networkManager.send({ type: 'restart' });
            this.stateMachine.change('menu');
        }
    }

    draw(ctx) {
        // Clear background
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw Game Over
        ctx.fillStyle = '#fff';
        ctx.font = '72px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GAME OVER', this.canvas.width / 2, this.canvas.height / 2 - 60);

        // Draw winner
        ctx.font = '32px sans-serif';
        ctx.fillText(`${this.winner} Wins!`, this.canvas.width / 2, this.canvas.height / 2 + 10);

        // Draw instruction
        ctx.font = '24px sans-serif';
        ctx.fillText('Click to Restart', this.canvas.width / 2, this.canvas.height / 2 + 80);
    }
}
