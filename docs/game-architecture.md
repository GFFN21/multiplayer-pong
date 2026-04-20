# Game Architecture

This document describes the high-level architecture of the Multiplayer Pong game.

## Core Components

The game is built using a modular state-machine pattern to manage transitions between different screens and game states.

- **`main.js`**: The entry point. It initializes the `NetworkManager` and `StateMachine`, and starts the core game loop.
- **`StateMachine`**: Orchestrates state transitions (Menu -> Gameplay -> GameOver).
- **`NetworkManager`**: Handles WebRTC Peer-to-Peer connection and signaling.
- **`GameplayState`**: Contains the core Pong logic, including physics, collision detection, and network synchronization.

## Architecture Diagram

The following diagram illustrates the relationship between core components and the game loop flow.

```mermaid
graph TD
    A[main.js] --> B[NetworkManager]
    A --> C[StateMachine]
    C --> D[MenuState]
    C --> E[GameplayState]
    C --> F[GameOverState]
    
    subgraph "Game Loop (requestAnimationFrame)"
        G[Update Active State]
        H[Draw Active State]
    end
    
    A --> G
    G --> H
    H --> G
    
    E <--> B
    B <--> I[Remote Peer]
```

## State Machine

The game transitions through three primary states. Each state is responsible for its own logic, input handling, and rendering.

```mermaid
stateDiagram-v2
    [*] --> Menu
    Menu --> Gameplay: Host/Join Session
    Gameplay --> GameOver: Game Finished
    GameOver --> Menu: Return to Menu
    Gameplay --> Menu: Connection Lost
```

### 1. Menu State
Handles the UI for starting or joining a game. It interacts with the `NetworkManager` to create or connect to a session ID.

### 2. Gameplay State
The core game engine.
- **Host**: Runs the full physics simulation (ball movement, collision detection) and broadcasts state updates.
- **Joiner**: Sends local paddle position to the host and renders the game state received from the host.

### 3. Game Over State
Displays the final score and allows players to return to the menu to start a new session.

## Data Flow

```mermaid
flowchart LR
    UserInput[User Input] --> State[Active State]
    State --> Logic[Game Logic]
    Logic --> Network[Network Manager]
    Network --> Peer[Remote Peer]
    Logic --> Renderer[Canvas Renderer]
```
