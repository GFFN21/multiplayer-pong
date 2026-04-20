/**
 * MENU STATE
 * 
 * The entry screen for the game. Now refactored to use native HTML/CSS UI.
 * This state manages the visibility of the #menu-screen and handles 
 * clicks from native HTML buttons.
 */

export class MenuState {
    constructor(stateMachine, canvas, networkManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.networkManager = networkManager;
        
        // UI Elements
        this.screen = document.getElementById('menu-screen');
        this.nameInput = document.getElementById('name-input');
        this.sessionInput = document.getElementById('session-input');
        this.statusDisplay = document.getElementById('network-status');
        this.sessionDisplay = document.getElementById('session-display');
        
        // Buttons
        this.hostBtn = document.getElementById('host-btn');
        this.joinBtn = document.getElementById('join-btn');
        this.trainingBtn = document.getElementById('training-btn');
        this.upgradesBtn = document.getElementById('upgrades-btn');

        this.setupListeners();

        this.networkManager.onConnectionChange = (status) => {
            if (status === 'connected') {
                this.stateMachine.change('gameplay');
            }
            this.statusDisplay.textContent = `Status: ${status}`;
        };
    }

    setupListeners() {
        this.hostBtn.onclick = () => {
            const name = this.nameInput.value.trim() || 'Player';
            this.networkManager.playerName = name;
            const sessionId = Math.floor(1000 + Math.random() * 9000).toString();
            this.sessionDisplay.textContent = `Session ID: ${sessionId}`;
            this.networkManager.hostSession(sessionId);
        };

        this.joinBtn.onclick = () => {
            const name = this.nameInput.value.trim() || 'Player';
            this.networkManager.playerName = name;
            const sessionId = this.sessionInput.value.trim();
            if (sessionId) {
                this.sessionDisplay.textContent = `Joining ${sessionId}...`;
                this.networkManager.joinSession(sessionId);
            } else {
                alert('Please enter a Session ID to join.');
            }
        };

        this.trainingBtn.onclick = () => {
            this.stateMachine.change('training');
        };

        this.upgradesBtn.onclick = () => {
            this.stateMachine.change('upgrades');
        };
    }

    enter() {
        this.screen.classList.remove('hidden');
        this.statusDisplay.textContent = 'Enter Name & Host/Join';
        this.sessionDisplay.textContent = '';
    }

    exit() {
        this.screen.classList.add('hidden');
    }

    handleInput(e) {
        // No longer using coordinate-based clicks for buttons.
        // Standard DOM event listeners handle this now.
    }

    draw(ctx) {
        // Clear background only. UI is rendered by HTML/CSS overlay.
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
}
