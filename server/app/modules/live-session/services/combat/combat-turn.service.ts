import { CombatTimerExpiredEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { CombatManager } from '@app/modules/live-session/services/combat/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';

@Injectable()
export class CombatTurnService implements OnModuleDestroy {
    private readonly subscriptionId = 'combat-turn-service';

    constructor(
        @Inject(EventBusService) private readonly eventBus: EventBusService,
        @Inject(CombatOrchestratorService) private readonly combatOrchestrator: CombatOrchestratorService,
        @Inject(CombatManager) private readonly combatManager: CombatManager,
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
        const newAttackerId = currentAttackerId === attackerId ? defenderId : attackerId;

        this.combatManager.updateCurrentAttacker(channelId, attackerId, defenderId, newAttackerId);

        this.eventBus.emit(CombatEventType.TurnChanged, {
            channelId,
            attackerId,
            defenderId,
            currentAttackerId: newAttackerId,
        });
    }
}
