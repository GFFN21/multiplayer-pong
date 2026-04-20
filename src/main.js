/**
 * PONG MULTIPLAYER - ENTRY POINT
 * 
 * This is the main bootstrap file for the application. It initializes the:
 * 1. NetworkManager: Handles all WebRTC and signaling communication.
 * 2. StateMachine: Manages transitions between Menu, Gameplay, and Game Over.
 * 3. Game Loop: A delta-time based requestAnimationFrame loop that ensures 
 *    consistent movement across different monitor refresh rates.
 */

import { StateMachine } from './state_machine.js';
import { MenuState } from './menu.js';
import { GameplayState } from './gameplay.js';
import { TrainingState } from './training.js';
import { GameOverState } from './gameover.js';
import { NetworkManager } from './network_manager.js';

const canvas = document.getElementById('pongCanvas');
const ctx = canvas.getContext('2d');

const networkManager = new NetworkManager();

// Initialize states
const sm = new StateMachine();
const states = {
    'menu': new MenuState(sm, canvas, networkManager),
    'gameplay': new GameplayState(sm, canvas, networkManager),
    'training': new TrainingState(sm, canvas),
    'gameover': new GameOverState(sm, canvas, networkManager)
};

sm.states = states;
sm.change('menu');

networkManager.onMessage = (data) => sm.handleNetworkMessage(data);

// Global event listeners
window.addEventListener('mousemove', (e) => sm.handleInput(e));
window.addEventListener('click', (e) => sm.handleInput(e));

let lastTime = 0;

function gameLoop(currentTime) {
    // Calculate delta time in seconds
    const dt = (currentTime - lastTime) / 1000;
    lastTime = currentTime;

    // Limit dt to prevent huge leaps if the tab was inactive
    const limitedDt = Math.min(dt, 0.1);

    sm.update(limitedDt);
    sm.draw(ctx);
    requestAnimationFrame(gameLoop);
}

// Start game
requestAnimationFrame((time) => {
    lastTime = time;
    gameLoop(time);
});
