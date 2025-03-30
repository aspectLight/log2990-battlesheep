import { CombatTimerExpiredEvent, CombatTimerUpdateEvent } from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { CombatManager } from '@app/modules/live-session/services/combat/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

const COMBAT_TIMER_CONSTANTS = {
    standardTurnDuration: 5,
    noEvasionTurnDuration: 3,
    tickIntervalMs: 1000,
};

@Injectable()
export class CombatTimerService implements OnModuleDestroy {
    private readonly timers: Record<string, NodeJS.Timeout> = {};
    private readonly logger = new Logger(CombatTimerService.name);

    constructor(
        @Inject(EventBusService) private readonly eventBus: EventBusService,
        @Inject(CombatOrchestratorService) private readonly combatOrchestrator: CombatOrchestratorService,
        @Inject(CombatManager) private readonly combatManager: CombatManager,
    ) {}

    onModuleDestroy(): void {
        this.logger.log('Destroying service, cleaning up all timers');
        this.cleanupAllTimers();
    }

    startTimer(channelId: string, attackerId: string, defenderId: string, initialTime?: number): boolean {
        const combatKey = this.generateCombatKey(channelId, attackerId, defenderId);

        if (this.timers[combatKey]) {
            this.logger.warn(`Timer already running for combat ${combatKey}`);
            return false;
        }

        const combat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
        if (!combat) {
            this.logger.warn(`Cannot start timer: combat ${combatKey} not found`);
            return false;
        }

        const duration = this.determineTurnDuration(combat);
        const startTime = initialTime ?? duration;

        this.combatManager.updateTurnDuration(channelId, attackerId, defenderId, duration);
        this.combatManager.updateTurnTimeRemaining(channelId, attackerId, defenderId, startTime);

        this.logger.log(`Starting timer for combat ${combatKey} with initial time ${startTime}s`);
        this.timers[combatKey] = setInterval(() => {
            this.tickTimer(channelId, attackerId, defenderId);
        }, COMBAT_TIMER_CONSTANTS.tickIntervalMs);

        return true;
    }

    stopTimer(channelId: string, attackerId: string, defenderId: string): boolean {
        const combatKey = this.generateCombatKey(channelId, attackerId, defenderId);

        if (!this.timers[combatKey]) {
            this.logger.warn(`Cannot stop timer: no active timer for combat ${combatKey}`);
            return false;
        }

        clearInterval(this.timers[combatKey]);
        delete this.timers[combatKey];
        this.logger.log(`Stopped timer for combat ${combatKey}`);

        return true;
    }

    getRemainingTime(channelId: string, attackerId: string, defenderId: string): number | null {
        const combat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
        if (!combat) {
            this.logger.warn('Cannot get remaining time: combat not found');
            return null;
        }

        return combat.combatTurn.turnTimeRemaining;
    }

    cleanupCombatTimers(channelId: string, attackerId: string, defenderId: string): boolean {
        const combatKey = this.generateCombatKey(channelId, attackerId, defenderId);
        this.logger.log(`Cleaning up timer for combat ${combatKey}`);
        return this.stopTimer(channelId, attackerId, defenderId);
    }

    cleanupAllTimers(): void {
        this.logger.log(`Cleaning up all timers (${Object.keys(this.timers).length} active)`);
        Object.keys(this.timers).forEach((combatKey) => {
            clearInterval(this.timers[combatKey]);
            this.logger.debug(`Cleared timer for ${combatKey}`);
        });

        Object.keys(this.timers).forEach((key) => delete this.timers[key]);
    }

    private determineTurnDuration(combat: CombatState): number {
        const currentAttackerId = combat.combatTurn.currentAttackerId;
        const evasionAttemptsLeft = combat.evasionAttemptsLeft[currentAttackerId];
        const duration = evasionAttemptsLeft > 0 ? COMBAT_TIMER_CONSTANTS.standardTurnDuration : COMBAT_TIMER_CONSTANTS.noEvasionTurnDuration;

        this.logger.debug(`Determined turn duration: ${duration}s for player ${currentAttackerId} (evasion attempts: ${evasionAttemptsLeft})`);
        return duration;
    }

    private tickTimer(channelId: string, attackerId: string, defenderId: string): void {
        const combatKey = this.generateCombatKey(channelId, attackerId, defenderId);
        const combat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
        if (!combat) {
            this.logger.warn(`Cannot tick timer: combat ${combatKey} not found, stopping timer`);
            this.stopTimer(channelId, attackerId, defenderId);
            return;
        }

        const currentTime = combat.combatTurn.turnTimeRemaining;
        const updatedTime = Math.max(0, currentTime - 1);

        this.logger.debug(`Timer tick for combat ${combatKey}: ${currentTime}s → ${updatedTime}s`);
        this.combatManager.updateTurnTimeRemaining(channelId, attackerId, defenderId, updatedTime);

        const timerUpdateEvent: CombatTimerUpdateEvent = {
            type: TimerEventType.CombatTimerUpdate,
            channelId,
            turnTimeRemaining: updatedTime,
        };
        this.eventBus.emit(TimerEventType.CombatTimerUpdate, timerUpdateEvent);
        this.logger.debug(`Emitted timer update event with time ${updatedTime}s`);

        if (updatedTime === 0) {
            this.logger.log(`Timer reached zero for combat ${combatKey}`);

            const timerExpiredEvent: CombatTimerExpiredEvent = {
                type: TimerEventType.CombatTimerExpired,
                channelId,
                attackerId,
                defenderId,
            };
            this.logger.log(`Emitting timer expired event for combat ${combatKey}`);
            this.eventBus.emit(TimerEventType.CombatTimerExpired, timerExpiredEvent);

            const updatedCombat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
            if (!updatedCombat) {
                this.logger.warn('Combat ended after timer expired, stopping timer');
                this.stopTimer(channelId, attackerId, defenderId);
                return;
            }

            const currentAttackerId = updatedCombat.combatTurn.currentAttackerId;
            const nextAttackerId = currentAttackerId === attackerId ? defenderId : attackerId;

            const nextTurnDuration =
                updatedCombat.evasionAttemptsLeft[nextAttackerId] > 0
                    ? COMBAT_TIMER_CONSTANTS.standardTurnDuration
                    : COMBAT_TIMER_CONSTANTS.noEvasionTurnDuration;

            const nextStartingTime = nextTurnDuration;

            this.logger.log(`Setting next turn time to ${nextStartingTime}s for player ${nextAttackerId}`);
            this.combatManager.updateTurnTimeRemaining(channelId, attackerId, defenderId, nextStartingTime);
        }
    }

    private generateCombatKey(channelId: string, attackerId: string, defenderId: string): string {
        return `${channelId}:${attackerId}:${defenderId}`;
    }
}
