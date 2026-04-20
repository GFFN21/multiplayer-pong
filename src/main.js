/**
 * PONG MULTIPLAYER - ENTRY POINT
 * 
 * This is the main bootstrap file for the application. It initializes the:
 * 1. NetworkManager: Handles all WebRTC and signaling communication.
 * 2. StatsManager: Manages persistent player progression and upgrades.
 * 3. StateMachine: Manages transitions between Menu, Gameplay, Training, and Upgrades.
 */

import { StateMachine } from './state_machine.js';
import { MenuState } from './menu.js';
import { GameplayState } from './gameplay.js';
import { TrainingState } from './training.js';
import { UpgradeState } from './upgrades.js';
import { PowerUpState } from './powerups.js';
import { GameOverState } from './gameover.js';
import { NetworkManager } from './network_manager.js';
import { StatsManager } from './stats.js';

const canvas = document.getElementById('pongCanvas');
const ctx = canvas.getContext('2d');

const networkManager = new NetworkManager();
const statsManager = new StatsManager();

// Initialize states
const sm = new StateMachine();
const states = {
    'menu': new MenuState(sm, canvas, networkManager),
    'gameplay': new GameplayState(sm, canvas, networkManager, statsManager),
    'training': new TrainingState(sm, canvas, statsManager),
    'upgrades': new UpgradeState(sm, canvas, statsManager),
    'powerup': new PowerUpState(sm, canvas, statsManager),
    'gameover': new GameOverState(sm, canvas, networkManager)
};

sm.states = states;
sm.change('menu');

networkManager.onMessage = (data) => sm.handleNetworkMessage(data);

// Global event listeners
window.addEventListener('mousemove', (e) => sm.handleInput(e));

let lastTime = 0;

function gameLoop(currentTime) {
    const dt = (currentTime - lastTime) / 1000;
    lastTime = currentTime;
    const limitedDt = Math.min(dt, 0.1);

    sm.update(limitedDt);
    sm.draw(ctx);
    requestAnimationFrame(gameLoop);
}

requestAnimationFrame((time) => {
    lastTime = time;
    gameLoop(time);
});
