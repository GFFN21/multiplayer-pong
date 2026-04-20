# Multiplayer WebRTC Pong

[Play here](https://gffn21.github.io/multiplayer-pong/)

A peer-to-peer, zero-dependency Pong clone built with Vanilla JavaScript and a minimal Python signaling server. This project demonstrates real-time synchronization between two browsers using WebRTC `RTCPeerConnection` and `RTCDataChannel`.

## 🚀 Features

- **P2P Multiplayer**: Direct connection between players for ultra-low latency.
- **Custom Signaling**: A lightweight Python backend that handles the WebRTC handshake without any external dependencies.
- **State Machine Architecture**: Clean separation between Menu, Gameplay, and Game Over states.
- **Dynamic Sync**: Automatic 3..2..1 countdown and "Ready" handshake to keep both players perfectly in sync.
- **Customization**: Support for player names displayed during the game and on the victory screen.
- **Training Ground**: A dedicated solo mode where you control both paddles locally to test physics or practice skills.
- **Delta-Time Physics**: Smooth, frame-rate independent gameplay.
- **Zero Configuration**: Easy local setup with a single automated script.

## 🛠️ Technology Stack

- **Frontend**: HTML5 Canvas, Vanilla JavaScript (ES Modules), CSS3.
- **Backend**: Python 3 (Native `http.server` for signaling).
- **Communication**: WebRTC (UDP-based P2P), HTTP Polling (Signaling).

## 📋 Prerequisites

- **Python 3.x** installed on your machine.
- A modern web browser (Chrome, Firefox, Safari, or Edge).

## 🏃 How to Run Locally

The easiest way to start a match is to use the included automation script:

1. **Clone the repository**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/multiplayer-pong.git
   cd multiplayer-pong
   ```

2. **Start the environment**:
   ```bash
   ./start_multiplayer.sh
   ```
   *This will start the signaling server, the game servers, and open two browser tabs automatically.*

3. **Play**:
   - In **Tab 1**: Enter your name, click **Host Game**, and share the 4-digit **Session ID**.
   - In **Tab 2**: Enter your name, type the **Session ID**, and click **Join Game**.

## 🌐 Deployment

This project is optimized for a zero-cost deployment:
- **Frontend**: Deploy to **GitHub Pages**.
- **Signaling Server**: Deploy to **Render.com** (Free Tier).

Detailed instructions can be found in the [deployment guide](.system_generated/artifacts/deployment_guide.md).

## 📂 Project Structure

- `src/`: Contain's the game logic and state management.
- `signaling.py`: The neutral signaling middleware for WebRTC handshakes.
- `server.py`: An alternative combined server for local testing.
- `start_multiplayer.sh`: Local development automation script.

## ⚖️ License

This project is open-source and free to use. See individual files for detailed documentation.
