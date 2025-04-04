import { CombatTimerExpiredEvent, CombatTimerUpdateEvent } from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { CombatManager } from '@app/modules/live-session/services/combat/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';

const COMBAT_TIMER_CONSTANTS = {
    standardTurnDuration: 5,
    noEvasionTurnDuration: 3,
    tickIntervalMs: 1000,
};

@Injectable()
export class CombatTimerService implements OnModuleDestroy {
    private readonly timers: Record<string, NodeJS.Timeout> = {};

    constructor(
        @Inject(EventBusService) private readonly eventBus: EventBusService,
        @Inject(CombatOrchestratorService) private readonly combatOrchestrator: CombatOrchestratorService,
        @Inject(CombatManager) private readonly combatManager: CombatManager,
    ) {}

    onModuleDestroy(): void {
        this.cleanupAllTimers();
    }

    startTimer(channelId: string, attackerId: string, defenderId: string): boolean {
        const combatKey = this.combatOrchestrator.generateCombatKey(channelId, attackerId, defenderId);

        if (this.timers[combatKey]) {
            return false;
        }

        const combat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
        if (!combat) {
            return false;
        }

        const duration = this.determineTurnDuration(combat);
        const startTime = duration;

        this.combatManager.updateTurnDuration(channelId, attackerId, defenderId, duration);
        this.combatManager.updateTurnTimeRemaining(channelId, attackerId, defenderId, startTime);

        this.timers[combatKey] = setInterval(() => {
            this.tickTimer(channelId, attackerId, defenderId);
        }, COMBAT_TIMER_CONSTANTS.tickIntervalMs);

        return true;
    }

    stopTimer(channelId: string, attackerId: string, defenderId: string): boolean {
        const combatKey = this.combatOrchestrator.generateCombatKey(channelId, attackerId, defenderId);

        if (!this.timers[combatKey]) {
            return false;
        }

        clearInterval(this.timers[combatKey]);
        delete this.timers[combatKey];

        return true;
    }

    getRemainingTime(channelId: string, attackerId: string, defenderId: string): number | null {
        const combat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
        if (!combat) {
            return null;
        }

        return combat.combatTurn.turnTimeRemaining;
    }

    cleanupCombatTimers(channelId: string, attackerId: string, defenderId: string): boolean {
        return this.stopTimer(channelId, attackerId, defenderId);
    }

    cleanupAllTimers(): void {
        Object.keys(this.timers).forEach((combatKey) => {
            clearInterval(this.timers[combatKey]);
        });

        Object.keys(this.timers).forEach((key) => delete this.timers[key]);
    }

    private determineTurnDuration(combat: CombatState): number {
        const currentAttackerId = combat.combatTurn.currentAttackerId;
        const evasionAttemptsLeft = combat.evasionAttemptsLeft[currentAttackerId];
        const duration = evasionAttemptsLeft > 0 ? COMBAT_TIMER_CONSTANTS.standardTurnDuration : COMBAT_TIMER_CONSTANTS.noEvasionTurnDuration;

        return duration;
    }

    private tickTimer(channelId: string, attackerId: string, defenderId: string): void {
        const combat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
        if (!combat) {
            this.stopTimer(channelId, attackerId, defenderId);
            return;
        }

        const currentTime = combat.combatTurn.turnTimeRemaining;
        const updatedTime = currentTime - 1;

        this.combatManager.updateTurnTimeRemaining(channelId, attackerId, defenderId, updatedTime);

        const timerUpdateEvent: CombatTimerUpdateEvent = {
            type: TimerEventType.CombatTimerUpdate,
            channelId,
            turnTimeRemaining: updatedTime,
        };
        this.eventBus.emit(TimerEventType.CombatTimerUpdate, timerUpdateEvent);

        if (updatedTime === 0) {
            const timerExpiredEvent: CombatTimerExpiredEvent = {
                type: TimerEventType.CombatTimerExpired,
                channelId,
                attackerId,
                defenderId,
            };
            this.eventBus.emit(TimerEventType.CombatTimerExpired, timerExpiredEvent);

            const updatedCombat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
            const combatWithNextAttacker = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);

            if (!updatedCombat || !combatWithNextAttacker) {
                this.stopTimer(channelId, attackerId, defenderId);
                return;
            }

            const nextTurnDuration = this.determineTurnDuration(combatWithNextAttacker);

            this.combatManager.updateTurnDuration(channelId, attackerId, defenderId, nextTurnDuration);
            this.combatManager.updateTurnTimeRemaining(channelId, attackerId, defenderId, nextTurnDuration);
        }
    }
}
