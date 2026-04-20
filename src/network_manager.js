/**
 * NETWORK MANAGER
 * 
 * This class handles all peer-to-peer (P2P) communication logic using WebRTC.
 * Key responsibilities:
 * 1. Signaling: Communicates with the Python backend to exchange WebRTC SDP offers/answers and ICE candidates.
 * 2. Connection Management: Initializes RTCPeerConnection and monitors it.
 * 3. Data Channels: Sets up binary/text data channels for low-latency game state synchronization.
 * 4. Dynamic Discovery: Automatically switches between local and production signaling endpoints.
 */

export class NetworkManager {
    constructor() {
        this.peerConnection = null;
        this.dataChannel = null;
        this.sessionId = null;
        this.role = null; // 'host' or 'joiner'

        // Environment detection for signaling server
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        this.signalingUrl = isLocal
            ? 'http://localhost:8080'
            : 'https://multiplayer-pong-yge2.onrender.com';

        this.onMessage = null; // Callback for state updates
        this.onConnectionChange = null; // Callback for connection status
        this.iceCandidates = [];
        this.isPolling = false;

        this.config = {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        };
    }

    async hostSession(sessionId) {
        this.role = 'host';
        this.sessionId = sessionId;
        this.peerConnection = new RTCPeerConnection(this.config);

        this.dataChannel = this.peerConnection.createDataChannel('gameData');
        this.setupDataChannel();

        this.peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                this.sendSignal('ice', event.candidate);
            }
        };

        const offer = await this.peerConnection.createOffer();
        await this.peerConnection.setLocalDescription(offer);
        await this.sendSignal('offer', offer);

        this.startPolling();
    }

    async joinSession(sessionId) {
        this.role = 'joiner';
        this.sessionId = sessionId;
        this.peerConnection = new RTCPeerConnection(this.config);

        this.peerConnection.ondatachannel = (event) => {
            this.dataChannel = event.channel;
            this.setupDataChannel();
        };

        this.peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                this.sendSignal('ice', event.candidate);
            }
        };

        // Poll for offer
        this.startPolling();
    }

    setupDataChannel() {
        this.dataChannel.onopen = () => {
            console.log('Data Channel Open');
            this.stopPolling();
            if (this.onConnectionChange) this.onConnectionChange('connected');
        };
        this.dataChannel.onclose = () => {
            console.log('Data Channel Closed');
            if (this.onConnectionChange) this.onConnectionChange('disconnected');
        };
        this.dataChannel.onmessage = (event) => {
            if (this.onMessage) {
                const data = JSON.parse(event.data);
                this.onMessage(data);
            }
        };
    }

    async sendSignal(type, data) {
        try {
            await fetch(this.signalingUrl, {
                method: 'POST',
                body: JSON.stringify({ sessionId: this.sessionId, type, data })
            });
        } catch (e) {
            console.error('Signaling error:', e);
        }
    }

    startPolling() {
        this.isPolling = true;
        const poll = async () => {
            if (!this.isPolling) return;
            try {
                const response = await fetch(`${this.signalingUrl}/${this.sessionId}`);
                const data = await response.json();

                if (this.role === 'host' && data.answer && !this.peerConnection.currentRemoteDescription) {
                    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer));
                    // Process any ICE candidates already received
                    for (const candidate of data.ice) {
                        await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
                    }
                } else if (this.role === 'joiner' && data.offer && !this.peerConnection.currentRemoteDescription) {
                    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data.offer));
                    const answer = await this.peerConnection.createAnswer();
                    await this.peerConnection.setLocalDescription(answer);
                    await this.sendSignal('answer', answer);

                    // Process any ICE candidates already received
                    for (const candidate of data.ice) {
                        await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
                    }
                }

                // Continuous ICE polling for both if connected but still trickling
                if (this.peerConnection && this.peerConnection.remoteDescription) {
                    // Add candidates that aren't already added logic? 
                    // For simplicity in this demo, just keep trying to add them.
                    for (const candidate of data.ice) {
                        try {
                            await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
                        } catch (e) { }
                    }
                }

            } catch (e) { }
            setTimeout(poll, 1000);
        };
        poll();
    }

    stopPolling() {
        this.isPolling = false;
    }

    send(data) {
        if (this.dataChannel && this.dataChannel.readyState === 'open') {
            this.dataChannel.send(JSON.stringify(data));
        }
    }
}
