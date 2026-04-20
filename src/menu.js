/**
 * MENU STATE
 * 
 * The entry screen for the game. It allows users to:
 * 1. Enter their display name.
 * 2. Host a new match (generates a unique Session ID).
 * 3. Join an existing match by ID.
 * 4. Monitor the connection status (Connecting, Connected, Disconnected).
 */

export class MenuState {
    constructor(stateMachine, canvas, networkManager) {
        this.stateMachine = stateMachine;
        this.canvas = canvas;
        this.networkManager = networkManager;
        
        this.nameInput = document.getElementById('name-input');
        this.sessionInput = document.getElementById('session-input');
        this.statusDisplay = document.getElementById('network-status');
        this.sessionDisplay = document.getElementById('session-display');
        
        this.networkManager.onConnectionChange = (status) => {
            if (status === 'connected') {
                this.stateMachine.change('gameplay');
            }
            this.statusDisplay.textContent = `Status: ${status}`;
        };
    }

    enter() {
        this.statusDisplay.textContent = 'Enter Name & Host/Join';
        this.sessionDisplay.textContent = '';
        this.sessionInput.style.display = 'inline-block';
        this.nameInput.style.display = 'inline-block';
    }

    handleInput(e) {
        if (e.type === 'click') {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            const name = this.nameInput.value.trim() || 'Player';
            this.networkManager.playerName = name; // Store it for usage in states

            // Host Button Area
            if (mouseX > 300 && mouseX < 500 && mouseY > 200 && mouseY < 250) {
                const sessionId = Math.floor(1000 + Math.random() * 9000).toString();
                this.sessionDisplay.textContent = `Session ID: ${sessionId}`;
                this.sessionInput.style.display = 'none';
                this.nameInput.style.display = 'none';
                this.networkManager.hostSession(sessionId);
            }

            // Join Button Area
            if (mouseX > 300 && mouseX < 500 && mouseY > 260 && mouseY < 310) {
                const sessionId = this.sessionInput.value.trim();
                if (sessionId) {
                    this.sessionDisplay.textContent = `Joining ${sessionId}...`;
                    this.sessionInput.style.display = 'none';
                    this.nameInput.style.display = 'none';
                    this.networkManager.joinSession(sessionId);
                } else {
                    alert('Please enter a Session ID to join.');
                }
            }

            // Training Ground Button Area
            if (mouseX > 300 && mouseX < 500 && mouseY > 320 && mouseY < 370) {
                this.sessionInput.style.display = 'none';
                this.nameInput.style.display = 'none';
                this.stateMachine.change('training');
            }
        }
    }

    draw(ctx) {
        // Clear background
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw title
        ctx.fillStyle = '#fff';
        ctx.font = '72px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PONG', this.canvas.width / 2, 80);

        // Host Button
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(300, 200, 200, 50);
        ctx.font = '24px sans-serif';
        ctx.fillText('Host Game', this.canvas.width / 2, 225);

        // Join Button
        ctx.strokeRect(300, 260, 200, 50);
        ctx.fillText('Join Game', this.canvas.width / 2, 285);

        // Training Ground Button
        ctx.strokeRect(300, 320, 200, 50);
        ctx.fillText('Training Ground', this.canvas.width / 2, 345);
    }
}
