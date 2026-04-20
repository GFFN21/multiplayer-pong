/**
 * INPUT MANAGER
 * 
 * This file provides an abstraction layer for player input.
 * It currently handles mouse movement, but its structure allows for 
 * easy expansion to Keyboard, Touch, or Gamepad support in the future.
 */

export class InputManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.currentY = 0;
        this.isInitialized = false;

        this.mouseMoveHandler = (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.currentY = e.clientY - rect.top;
        };
    }

    /**
     * Set up the event listeners.
     */
    init() {
        if (this.isInitialized) return;
        window.addEventListener('mousemove', this.mouseMoveHandler);
        this.isInitialized = true;
    }

    /**
     * Clean up listeners (useful when changing states if needed).
     */
    destroy() {
        window.removeEventListener('mousemove', this.mouseMoveHandler);
        this.isInitialized = false;
    }

    /**
     * Returns the current vertical position of the input (usually mouse).
     */
    getTargetY() {
        return this.currentY;
    }
}
