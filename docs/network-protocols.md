# Network Protocols

This document details the networking stack used for peer-to-peer multiplayer communication, including signaling and the game synchronization protocol.

## Connection Stack

The game uses **WebRTC** for direct Peer-to-Peer (P2P) communication, ensuring low-latency data exchange.

- **Transport**: WebRTC `RTCDataChannel` (Unreliable/Ordered mode for low-latency game state).
- **Signaling**: HTTP-based polling via a custom Python server (`signaling.py`).
- **Data Serialization**: JSON-encoded strings.

## Signaling Flow

Since WebRTC requires an initial exchange of connection metadata (SDP offers/answers and ICE candidates), a signaling server acts as a middleman until the direct P2P link is established.

```mermaid
sequenceDiagram
    participant H as Host (Player 1)
    participant S as Signaling Server (Python)
    participant J as Joiner (Player 2)

    Note over H, J: Phase 1: SDP Handshake
    H->>S: POST / (Offer SDP)
    J->>S: GET /session-id (Poll for Offer)
    S-->>J: Return Offer SDP
    J->>S: POST / (Answer SDP)
    H->>S: GET /session-id (Poll for Answer)
    S-->>H: Return Answer SDP

    Note over H, J: Phase 2: ICE Trickle
    H->>S: POST / (ICE Candidates)
    J->>S: POST / (ICE Candidates)
    H->>S: GET /session-id (Poll for ICE)
    J->>S: GET /session-id (Poll for ICE)

    Note over H, J: Phase 3: P2P Connected
    H->>J: Established RTCDataChannel
    J->>H: Bidirectional Data Flow
    Note over S: Server no longer needed
```

## Gameplay Protocol

Once connected, players exchange data frames via the `RTCDataChannel`.

### 1. Host -> Joiner (State Sync)
The host runs the definitive physics simulation and broadcasts the game state at ~60fps.

**Payload Structure:**
```json
{
  "type": "state",
  "paddleHostY": 250,
  "paddleJoinerY": 300,
  "ball": {
    "x": 400,
    "y": 300
  },
  "score": {
    "host": 2,
    "joiner": 1
  }
}
```

### 2. Joiner -> Host (Input Sync)
The joiner sends their paddle position to the host. The host uses this value in the next physics tick.

**Payload Structure:**
```json
{
  "type": "input",
  "paddleY": 310
}
```

## Signaling Server API

The Python signaling server (`signaling.py`) provides a simple REST-like interface:

- `POST /`: Submit signaling data (`{ sessionId, type: 'offer'|'answer'|'ice', data }`).
- `GET /{sessionId}`: Retrieve all data for a specific session.
- `OPTIONS /`: Handled for CORS compatibility.

## Connection Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Disconnected
    Disconnected --> Connecting: Host/Join Initiated
    Connecting --> Signaling: Exchanging SDP/ICE
    Signaling --> Connected: RTCDataChannel Open
    Connected --> Disconnected: Peer Closed / Error
    Connected --> Gameplay: Ready
```
