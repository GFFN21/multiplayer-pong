/**
 * STATS MANAGER (V2 - MULTI-PADDLE INVENTORY)
 * 
 * Handles persistence of player progression, currency, and the 3-slot 
 * paddle collection system. 
 */

export class StatsManager {
    constructor() {
        this.storageKey = 'pong_multiplayer_stats_v2';
        this.stats = {
            coins: 150, // Initial balance
            inventory: [
                { name: 'DeRacketty', level: 1, spd: 2, wdt: 2, pwr: 1 }
            ],
            selectedIndex: 0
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

    /**
     * Creates a new paddle if slots are available.
     * Costs 10 coins.
     */
    addPaddle(name) {
        if (this.stats.inventory.length < 3 && this.spendCoins(10)) {
            this.stats.inventory.push({
                name: name || 'New Paddle',
                level: 1,
                spd: 1,
                wdt: 1,
                pwr: 1
            });
            this.save();
            return true;
        }
        return false;
    }

    /**
     * Upgrades a specific stat of a specific paddle.
     * Cost scales with level.
     */
    upgradeStat(paddleIndex, statKey) {
        const paddle = this.stats.inventory[paddleIndex];
        if (!paddle) return false;

        const currentVal = paddle[statKey];
        if (currentVal >= 5) return false; // Max level 5 for now

        const cost = currentVal * 50; // Scaling cost
        if (this.spendCoins(cost)) {
            paddle[statKey]++;
            // Overall level is an average or sum
            paddle.level = Math.floor((paddle.spd + paddle.wdt + paddle.pwr) / 3);
            this.save();
            return true;
        }
        return false;
    }

    selectPaddle(index) {
        if (this.stats.inventory[index]) {
            this.stats.selectedIndex = index;
            this.save();
        }
    }

    getActivePaddle() {
        return this.stats.inventory[this.stats.selectedIndex];
    }

    /**
     * Physics conversions
     */
    getPaddleHeight() {
        const p = this.getActivePaddle();
        // Base 70 + (level * 15)
        return 70 + (p.wdt * 15);
    }

    getPaddlePower() {
        const p = this.getActivePaddle();
        // Base increment 1.05 + small bonus per power level
        return 1.05 + (p.pwr * 0.02);
    }
}
