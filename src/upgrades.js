/**
 * UPGRADE STATE
 * 
 * This state provides the 'Shop' interface. Now refactored to use 
 * native HTML/CSS UI for the list and interactions.
 */

export class UpgradeState {
    constructor(stateMachine, canvas, statsManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.statsManager = statsManager;
        
        // UI Elements
        this.screen = document.getElementById('upgrades-screen');
        this.balanceDisplay = document.getElementById('coin-balance');
        this.paddleLevelDisplay = document.getElementById('paddle-level');
        this.buyPaddleBtn = document.getElementById('buy-paddle-btn');
        this.backBtn = document.getElementById('back-to-menu-btn');

        this.setupListeners();
    }

    setupListeners() {
        this.backBtn.onclick = () => {
            this.stateMachine.change('menu');
        };

        this.buyPaddleBtn.onclick = () => {
            const cost = 50;
            if (this.statsManager.stats.coins >= cost && this.statsManager.stats.paddleSizeLevel < 5) {
                if (this.statsManager.spendCoins(cost)) {
                    this.statsManager.upgradePaddleSize();
                    this.syncUI();
                }
            }
        };
    }

    syncUI() {
        this.balanceDisplay.textContent = `Coins: ${this.statsManager.stats.coins}`;
        this.paddleLevelDisplay.textContent = `Level: ${this.statsManager.stats.paddleSizeLevel}/5`;
        
        if (this.statsManager.stats.paddleSizeLevel >= 5) {
            this.buyPaddleBtn.textContent = 'MAXED';
            this.buyPaddleBtn.disabled = true;
        } else {
            this.buyPaddleBtn.textContent = 'Buy (50)';
            this.buyPaddleBtn.disabled = false;
        }
    }

    enter() {
        this.screen.classList.remove('hidden');
        this.syncUI();
    }

    exit() {
        this.screen.classList.add('hidden');
    }

    handleInput(e) {
        // Handled by DOM listeners
    }

    update(dt) {}

    draw(ctx) {
        // Clear background
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
}
