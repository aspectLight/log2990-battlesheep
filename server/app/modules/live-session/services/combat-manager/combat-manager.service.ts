import { CombatState } from '@app/modules/live-session/models/combat.model';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class CombatManager {
    constructor(@Inject(CombatOrchestratorService) private readonly combatOrchestrator: CombatOrchestratorService) {}

    updateEvasionAttemptsLeft(channelId: string, attackerId: string, defenderId: string, playerId: string, attemptsLeft: number): boolean {
        return this.combatOrchestrator.updateCombat(channelId, attackerId, defenderId, (combat) => {
            combat.evasionAttemptsLeft[playerId] = attemptsLeft;
        });
    }

    decrementEvasionAttempts(channelId: string, attackerId: string, defenderId: string, playerId: string): boolean {
        return this.combatOrchestrator.updateCombat(channelId, attackerId, defenderId, (combat) => {
            if (combat.evasionAttemptsLeft[playerId] > 0) {
                combat.evasionAttemptsLeft[playerId]--;
            }
        });
    }

    updateCombatState(channelId: string, attackerId: string, defenderId: string, updateFn: (state: CombatState) => void): boolean {
        return this.combatOrchestrator.updateCombat(channelId, attackerId, defenderId, updateFn);
    }

    updateCurrentAttacker(channelId: string, attackerId: string, defenderId: string, newAttackerId: string): boolean {
        return this.combatOrchestrator.updateCombat(channelId, attackerId, defenderId, (combat) => {
            combat.combatTurn.currentAttackerId = newAttackerId;
        });
    }

    updateCombatTurn(channelId: string, attackerId: string, defenderId: string, newAttackerId: string): boolean {
        return this.updateCombatState(channelId, attackerId, defenderId, (combat) => {
            combat.combatTurn.currentAttackerId = newAttackerId;
        });
    }

    updateChannelId(channelId: string, attackerId: string, defenderId: string, newChannelId: string): boolean {
        return this.updateCombatState(channelId, attackerId, defenderId, (combat) => {
            combat.channelId = newChannelId;
        });
    }

    updateAttackerId(channelId: string, attackerId: string, defenderId: string, newAttackerId: string): boolean {
        return this.updateCombatState(channelId, attackerId, defenderId, (combat) => {
            combat.attackerId = newAttackerId;
        });
    }

    updateDefenderId(channelId: string, attackerId: string, defenderId: string, newDefenderId: string): boolean {
        return this.updateCombatState(channelId, attackerId, defenderId, (combat) => {
            combat.defenderId = newDefenderId;
        });
    }

    updateTurnDuration(channelId: string, attackerId: string, defenderId: string, durationSeconds: number): boolean {
        return this.updateCombatState(channelId, attackerId, defenderId, (combat) => {
            combat.combatTurn.turnDuration = durationSeconds;
        });
    }

    updateTurnTimeRemaining(channelId: string, attackerId: string, defenderId: string, timeRemaining: number): boolean {
        return this.updateCombatState(channelId, attackerId, defenderId, (combat) => {
            combat.combatTurn.turnTimeRemaining = timeRemaining;
        });
    }

    decrementTurnTimeRemaining(channelId: string, attackerId: string, defenderId: string, decrementAmount: number = 1): boolean {
        return this.updateCombatState(channelId, attackerId, defenderId, (combat) => {
            combat.combatTurn.turnTimeRemaining = Math.max(0, combat.combatTurn.turnTimeRemaining - decrementAmount);
        });
    }

    updateHasPerformedAction(channelId: string, attackerId: string, defenderId: string, value: boolean): boolean {
        return this.combatOrchestrator.updateCombat(channelId, attackerId, defenderId, (combat) => {
            combat.combatTurn.hasPerformedAction = value;
        });
    }

    getCombat(channelId: string, attackerId: string, defenderId: string): CombatState | null {
        return this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
    }

    getPlayerCombat(channelId: string, playerId: string): CombatState | null {
        return this.combatOrchestrator.getPlayerCombat(channelId, playerId);
    }
}
