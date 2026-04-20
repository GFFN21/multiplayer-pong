/**
 * STATS MANAGER
 * 
 * This file handles the persistence of player progression.
 * It uses localStorage to save 'coins' and 'upgrade levels' so that 
 * your progress is maintained across site refreshes.
 */

export class StatsManager {
    constructor() {
        this.storageKey = 'pong_multiplayer_stats';
        this.stats = {
            coins: 100, // Starter coins
            paddleSizeLevel: 0,
            paddleSpeedLevel: 0
        };
        this.load();
    }

    load() {
        const saved = localStorage.getItem(this.storageKey);
        if (saved) {
            try {
                this.stats = { ...this.stats, ...JSON.parse(saved) };
            } catch (e) {
                console.error('Failed to load stats:', e);
            }
        }
    }

    save() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.stats));
    }

    addCoins(amount) {
        this.stats.coins += amount;
        this.save();
    }

    spendCoins(amount) {
        if (this.stats.coins >= amount) {
            this.stats.coins -= amount;
            this.save();
            return true;
        }
        return false;
    }

    upgradePaddleSize() {
        if (this.stats.paddleSizeLevel < 5) {
            this.stats.paddleSizeLevel++;
            this.save();
        }
    }

    getPaddleHeight() {
        // Base height 80 + 10 per level
        return 80 + (this.stats.paddleSizeLevel * 10);
    }
}
