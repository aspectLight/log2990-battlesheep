import { CombatTimerExpiredEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { CombatActionService } from '@app/modules/live-session/services/combat-action/combat-action.service';
import { CombatManager } from '@app/modules/live-session/services/combat-manager/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { CombatActionType } from '@common/dtos/combat-event.dto';
import { Injectable, OnModuleDestroy } from '@nestjs/common';

@Injectable()
export class CombatTurnService implements OnModuleDestroy {
    private readonly subscriptionId = 'combat-turn-service';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly combatOrchestrator: CombatOrchestratorService,
        private readonly combatManager: CombatManager,
        private readonly combatActionService: CombatActionService,
    ) {
        this.registerEventListeners();
    }

    onModuleDestroy(): void {
        this.unregisterEventListeners();
    }

    private registerEventListeners(): void {
        this.eventBus.on(TimerEventType.CombatTimerExpired, this.handleCombatTimerExpired.bind(this), this.subscriptionId);
    }

    private unregisterEventListeners(): void {
        this.eventBus.unsubscribeAll(this.subscriptionId);
    }

    private handleCombatTimerExpired(event: CombatTimerExpiredEvent): void {
        const { channelId, attackerId, defenderId } = event;

        const combat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
        if (!combat) {
            return;
        }

        const currentAttackerId = combat.combatTurn.currentAttackerId;

        this.handleAutomaticAttackIfNeeded(channelId, currentAttackerId, combat);

        const newAttackerId = this.determineNextAttacker(attackerId, defenderId, currentAttackerId);

        this.updateCombatStateForNewTurn(channelId, attackerId, defenderId, newAttackerId);

        this.emitTurnChangedEvent(channelId, attackerId, defenderId, newAttackerId);
    }

    private handleAutomaticAttackIfNeeded(channelId: string, currentAttackerId: string, combat: CombatState): void {
        const hasPerformedAction = combat.combatTurn.hasPerformedAction === true;

        if (!hasPerformedAction) {
            this.combatActionService.attack(channelId, currentAttackerId, CombatActionType.Automatic);
        }
    }

    private determineNextAttacker(attackerId: string, defenderId: string, currentAttackerId: string): string {
        return currentAttackerId === attackerId ? defenderId : attackerId;
    }

    private updateCombatStateForNewTurn(channelId: string, attackerId: string, defenderId: string, newAttackerId: string): void {
        this.combatManager.updateCurrentAttacker(channelId, attackerId, defenderId, newAttackerId);
        this.combatManager.updateHasPerformedAction(channelId, attackerId, defenderId, false);
    }

    private emitTurnChangedEvent(channelId: string, attackerId: string, defenderId: string, newAttackerId: string): void {
        this.eventBus.emit(CombatEventType.TurnChanged, {
            channelId,
            attackerId,
            defenderId,
            currentAttackerId: newAttackerId,
        });
    }
}
