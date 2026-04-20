/**
 * PADDLE SELECTION STATE
 * 
 * Logic for the 3-card inventory screen where players choose 
 * their active paddle or enter the upgrade (power-up) menu.
 */

export class UpgradeState {
    constructor(stateMachine, canvas, statsManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.statsManager = statsManager;
        
        // UI Elements
        this.screen = document.getElementById('upgrades-screen');
        this.paddleList = document.getElementById('paddle-list');
        this.coinsDisplay = document.getElementById('inventory-coins');
        this.backBtn = document.getElementById('back-to-menu-btn');

        // Modal Elements
        this.modal = document.getElementById('create-modal');
        this.createNameInput = document.getElementById('new-paddle-name');
        this.confirmCreateBtn = document.getElementById('confirm-create-btn');
        this.cancelCreateBtn = document.getElementById('cancel-create-btn');

        this.setupGeneralListeners();
    }

    setupGeneralListeners() {
        this.backBtn.onclick = () => this.stateMachine.change('menu');

        this.cancelCreateBtn.onclick = () => this.modal.classList.add('hidden');
        
        this.confirmCreateBtn.onclick = () => {
            const name = this.createNameInput.value.trim() || 'Custom Paddle';
            if (this.statsManager.addPaddle(name)) {
                this.modal.classList.add('hidden');
                this.renderCards();
            } else {
                alert('Not enough coins (10) or no slots available!');
            }
        };
    }

    renderCards() {
        this.paddleList.innerHTML = '';
        this.coinsDisplay.textContent = `Coins: ${this.statsManager.stats.coins}`;

        for (let i = 0; i < 3; i++) {
            const paddle = this.statsManager.stats.inventory[i];
            const isSelected = this.statsManager.stats.selectedIndex === i;
            
            const card = document.createElement('div');
            card.className = `paddle-card ${isSelected ? 'selected' : ''} ${!paddle ? 'empty-slot' : ''}`;
            
            if (paddle) {
                card.innerHTML = `
                    <div class="card-name">${paddle.name}</div>
                    <div class="card-lvl">Lvl ${paddle.level}</div>
                    <div class="paddle-icon"></div>
                    <div class="card-stats">
                        ${this.renderStatRow('spd', paddle.spd)}
                        ${this.renderStatRow('wdt', paddle.wdt)}
                        ${this.renderStatRow('pwr', paddle.pwr)}
                    </div>
                    <div class="card-actions">
                        <button class="pwr-up-btn">PWR-UP</button>
                        <button class="trash-btn">🗑️</button>
                    </div>
                `;

                // Card Clicks
                card.onclick = (e) => {
                    if (e.target.tagName === 'BUTTON') return;
                    this.statsManager.selectPaddle(i);
                    this.renderCards();
                };

                card.querySelector('.pwr-up-btn').onclick = () => {
                    this.statsManager.selectPaddle(i); // Auto-select when upgrading
                    this.stateMachine.change('powerup');
                };

                card.querySelector('.trash-btn').onclick = () => {
                    if (confirm(`Reset ${paddle.name}?`)) {
                        this.statsManager.stats.inventory.splice(i, 1);
                        this.statsManager.save();
                        this.renderCards();
                    }
                };

            } else {
                card.innerHTML = `
                    <div class="card-name">Empty</div>
                    <div class="card-lvl">New</div>
                    <div class="paddle-icon"><span class="plus-sign">+</span></div>
                    <div class="card-stats" style="opacity: 0.2">
                        ${this.renderStatRow('spd', 0)}
                        ${this.renderStatRow('wdt', 0)}
                        ${this.renderStatRow('pwr', 0)}
                    </div>
                `;
                card.onclick = () => {
                    this.createNameInput.value = '';
                    this.modal.classList.remove('hidden');
                };
            }

            this.paddleList.appendChild(card);
        }
    }

    renderStatRow(label, value) {
        let bars = '';
        for (let i = 1; i <= 5; i++) {
            bars += `<div class="bar-block ${i <= value ? 'filled' : ''}"></div>`;
        }
        return `
            <div class="stat-row">
                <span class="stat-label">${label}</span>
                <div class="stat-bars">${bars}</div>
            </div>
        `;
    }

    enter() {
        this.screen.classList.remove('hidden');
        this.renderCards();
    }

    exit() {
        this.screen.classList.add('hidden');
        this.modal.classList.add('hidden');
    }

    handleInput(e) {}
    update(dt) {}
    draw(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
}
