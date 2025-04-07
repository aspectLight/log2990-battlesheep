import { CombatTimerExpiredEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { CombatActionService } from '@app/modules/live-session/services/combat-action/combat-action.service';
import { CombatManager } from '@app/modules/live-session/services/combat-manager/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { CombatActionType } from '@common/dtos/combat-event.dto';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';

@Injectable()
export class CombatTurnService implements OnModuleDestroy {
    private readonly subscriptionId = 'combat-turn-service';

    constructor(
        @Inject(EventBusService) private readonly eventBus: EventBusService,
        @Inject(CombatOrchestratorService) private readonly combatOrchestrator: CombatOrchestratorService,
        @Inject(CombatManager) private readonly combatManager: CombatManager,
        @Inject(CombatActionService) private readonly combatActionService: CombatActionService,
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

        const hasPerformedAction = combat.combatTurn.hasPerformedAction === true;

        if (!hasPerformedAction) {
            this.combatActionService.attack(channelId, currentAttackerId, CombatActionType.Automatic);
        }

        const newAttackerId = currentAttackerId === attackerId ? defenderId : attackerId;
        this.combatManager.updateCurrentAttacker(channelId, attackerId, defenderId, newAttackerId);

        this.combatManager.updateHasPerformedAction(channelId, attackerId, defenderId, false);

        this.eventBus.emit(CombatEventType.TurnChanged, {
            channelId,
            attackerId,
            defenderId,
            currentAttackerId: newAttackerId,
        });
    }
}
