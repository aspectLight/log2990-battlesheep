import { CombatRegistry, CombatState } from '@app/modules/live-session/models/combat.model';
import { tryCatchSync } from '@app/modules/live-session/utils/async-utils';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CombatOrchestratorService {
    private combatRegistry: CombatRegistry = {};

    addCombat(combat: CombatState): boolean {
        const result = tryCatchSync(() => this.executeAddCombat(combat));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    removeCombat(channelId: string, attackerId: string, defenderId: string): boolean {
        const result = tryCatchSync(() => this.executeRemoveCombat(channelId, attackerId, defenderId));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    getCombat(channelId: string, attackerId: string, defenderId: string): CombatState | null {
        const key = this.generateCombatKey(channelId, attackerId, defenderId);
        return this.combatRegistry[key] || null;
    }

    getPlayerCombat(channelId: string, playerId: string): CombatState | null {
        const combats = this.getAllCombats();
        return combats.find((combat) => combat.channelId === channelId && (combat.attackerId === playerId || combat.defenderId === playerId)) || null;
    }

    updateCombat(channelId: string, attackerId: string, defenderId: string, updater: (combat: CombatState) => void): boolean {
        const result = tryCatchSync(() => this.executeUpdateCombat(channelId, attackerId, defenderId, updater));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    hasCombat(channelId: string, attackerId: string, defenderId: string): boolean {
        const key = this.generateCombatKey(channelId, attackerId, defenderId);
        return !!this.combatRegistry[key];
    }

    isPlayerInCombat(channelId: string, playerId: string): boolean {
        return this.getAllCombats().some(
            (combat) => combat.channelId === channelId && (combat.attackerId === playerId || combat.defenderId === playerId),
        );
    }

    getAllCombats(): CombatState[] {
        return Object.values(this.combatRegistry);
    }

    getCombatCount(): number {
        return Object.keys(this.combatRegistry).length;
    }

    generateCombatKey(channelId: string, attackerId: string, defenderId: string): string {
        const players = [attackerId, defenderId].sort((a, b) => a.localeCompare(b));
        return `${channelId}:${players[0]}:${players[1]}`;
    }

    private registerCombat(combat: CombatState): void {
        const key = this.generateCombatKey(combat.channelId, combat.attackerId, combat.defenderId);
        this.combatRegistry[key] = combat;
    }

    private executeAddCombat(combat: CombatState): boolean {
        const { channelId, attackerId, defenderId } = combat;

        if (this.hasCombat(channelId, attackerId, defenderId)) {
            return false;
        }

        this.registerCombat(combat);
        return true;
    }

    private executeRemoveCombat(channelId: string, attackerId: string, defenderId: string): boolean {
        if (!this.hasCombat(channelId, attackerId, defenderId)) {
            return false;
        }

        const key = this.generateCombatKey(channelId, attackerId, defenderId);
        delete this.combatRegistry[key];
        return true;
    }

    private executeUpdateCombat(channelId: string, attackerId: string, defenderId: string, updater: (combat: CombatState) => void): boolean {
        const combat = this.getCombat(channelId, attackerId, defenderId);
        if (!combat) {
            return false;
        }

        updater(combat);
        const key = this.generateCombatKey(channelId, attackerId, defenderId);
        this.combatRegistry[key] = combat;
        return true;
    }
}
