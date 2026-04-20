export class StateMachine {
    constructor(states) {
        this.states = states;
        this.currentState = null;
    }

    change(stateName, params) {
        if (this.currentState && this.currentState.exit) {
            this.currentState.exit();
        }
        
        this.currentState = this.states[stateName];
        
        if (this.currentState && this.currentState.enter) {
            this.currentState.enter(params);
        }
    }

    update(dt) {
        if (this.currentState && this.currentState.update) {
            this.currentState.update(dt);
        }
    }

    draw(ctx) {
        if (this.currentState && this.currentState.draw) {
            this.currentState.draw(ctx);
        }
    }

    handleInput(event) {
        if (this.currentState && this.currentState.handleInput) {
            this.currentState.handleInput(event);
        }
    }

    handleNetworkMessage(data) {
        if (this.currentState && this.currentState.handleNetworkMessage) {
            this.currentState.handleNetworkMessage(data);
        }
    }
}
