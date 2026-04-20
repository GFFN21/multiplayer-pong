/**
 * NETWORK MANAGER (V2 - WEBSOCKETS)
 * 
 * Refactored to support the Authoritative Server architecture.
 * Replaces WebRTC P2P logic with a persistent WebSocket connection.
 */

export class NetworkManager {
    constructor() {
        this.socket = null;
        this.sessionId = null;
        this.role = null; 

        // Environment detection
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        this.wsUrl = isLocal
            ? 'ws://localhost:8080'
            : 'wss://multiplayer-pong-yge2.onrender.com';

        this.onMessage = null; // Callback for server state updates
        this.onConnectionChange = null; // Callback for connection status
        this.playerName = 'Player';
    }

    connect() {
        return new Promise((resolve, reject) => {
            if (this.socket && this.socket.readyState === WebSocket.OPEN) {
                resolve();
                return;
            }

            this.socket = new WebSocket(this.wsUrl);

            this.socket.onopen = () => {
                console.log('WebSocket Connected');
                if (this.onConnectionChange) this.onConnectionChange('connected');
                resolve();
            };

            this.socket.onclose = () => {
                console.log('WebSocket Closed');
                if (this.onConnectionChange) this.onConnectionChange('disconnected');
            };

            this.socket.onerror = (err) => {
                console.error('WebSocket Error:', err);
                reject(err);
            };

            this.socket.onmessage = (event) => {
                const data = JSON.parse(event.data);
                
                // Internal message handling
                if (data.type === 'init') {
                    this.role = data.role;
                } else if (this.onMessage) {
                    this.onMessage(data);
                }
            };
        });
    }

    async hostSession(sessionId, paddleStats = { height: 80, power: 1.05 }) {
        await this.connect();
        this.sessionId = sessionId;
        this.send({
            type: 'join',
            sessionId: this.sessionId,
            name: this.playerName,
            paddleHeight: paddleStats.height,
            paddlePower: paddleStats.power
        });
    }

    async joinSession(sessionId, paddleStats = { height: 80, power: 1.05 }) {
        await this.connect();
        this.sessionId = sessionId;
        this.send({
            type: 'join',
            sessionId: this.sessionId,
            name: this.playerName,
            paddleHeight: paddleStats.height,
            paddlePower: paddleStats.power
        });
    }

    send(data) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(data));
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.close();
        }
    }
}
