/**
 * POWER-UP STATE
 * 
 * Logic for upgrading the specific attributes of a single paddle.
 * Features stat bars and scaling costs.
 */

export class PowerUpState {
    constructor(stateMachine, canvas, statsManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.statsManager = statsManager;
        
        // UI Elements
        this.screen = document.getElementById('powerup-screen');
        this.paddleName = document.getElementById('focus-paddle-name');
        this.coinsDisplay = document.getElementById('powerup-coins');
        this.backBtn = document.getElementById('back-to-selection-btn');

        this.wdtBars = document.getElementById('wdt-bars');
        this.pwrBars = document.getElementById('pwr-bars');
        this.spdBars = document.getElementById('spd-bars');

        this.buyWdtBtn = document.getElementById('buy-wdt-btn');
        this.buyPwrBtn = document.getElementById('buy-pwr-btn');

        this.setupListeners();
    }

    setupListeners() {
        this.backBtn.onclick = () => this.stateMachine.change('upgrades');

        this.buyWdtBtn.onclick = () => {
            if (this.statsManager.upgradeStat(this.statsManager.stats.selectedIndex, 'wdt')) {
                this.syncUI();
            }
        };

        this.buyPwrBtn.onclick = () => {
            if (this.statsManager.upgradeStat(this.statsManager.stats.selectedIndex, 'pwr')) {
                this.syncUI();
            }
        };
    }

    syncUI() {
        const paddle = this.statsManager.getActivePaddle();
        if (!paddle) return;

        this.paddleName.textContent = paddle.name;
        this.coinsDisplay.textContent = `Coins: ${this.statsManager.stats.coins}`;

        this.renderBars(this.wdtBars, paddle.wdt);
        this.renderBars(this.pwrBars, paddle.pwr);
        this.renderBars(this.spdBars, paddle.spd);

        // Update Button text (cost)
        this.updateButton(this.buyWdtBtn, paddle.wdt);
        this.updateButton(this.buyPwrBtn, paddle.pwr);
    }

    updateButton(btn, currentVal) {
        if (currentVal >= 5) {
            btn.textContent = 'MAXED';
            btn.disabled = true;
        } else {
            const cost = currentVal * 50;
            btn.textContent = `Upgrade (${cost})`;
            btn.disabled = this.statsManager.stats.coins < cost;
        }
    }

    renderBars(container, value) {
        container.innerHTML = '';
        for (let i = 1; i <= 5; i++) {
            const block = document.createElement('div');
            block.className = `bar-block ${i <= value ? 'filled' : ''}`;
            container.appendChild(block);
        }
    }

    enter() {
        this.screen.classList.remove('hidden');
        this.syncUI();
    }

    exit() {
        this.screen.classList.add('hidden');
    }

    handleInput(e) {}
    update(dt) {}
    draw(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
}
