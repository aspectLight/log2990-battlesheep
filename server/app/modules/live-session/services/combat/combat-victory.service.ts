import { CombatEvasionSuccessEvent, PlayerAttributesUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType, PlayerEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { CombatLifecycleService } from '@app/modules/live-session/services/combat/combat-lifecycle.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Inject, Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

@Injectable()
export class CombatVictoryService implements OnModuleInit, OnModuleDestroy {
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'combat-victory-service';

    constructor(
        @Inject(EventBusService) private readonly eventBus: EventBusService,
        @Inject(CombatLifecycleService) private readonly combatLifecycleService: CombatLifecycleService,
        @Inject(CombatOrchestratorService) private readonly combatOrchestrator: CombatOrchestratorService,
    ) {}

    onModuleInit(): void {
        this.subscribeToEvents();
    }

    onModuleDestroy(): void {
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private subscribeToEvents(): void {
        this.eventSubscriptions.add(
            this.eventBus.on(PlayerEventType.AttributeUpdated, this.handlePlayerAttributeUpdated.bind(this), this.subscriberId),
        );

        this.eventSubscriptions.add(this.eventBus.on(CombatEventType.EvasionSuccess, this.handleEvasionSuccess.bind(this), this.subscriberId));
    }

    private handlePlayerAttributeUpdated(event: PlayerAttributesUpdatedEvent): void {
        const { channelId, playerId, attributeType, newValue } = event;

        if (attributeType !== Attribute.Health) return;

        if (newValue <= 0) {
            const combat = this.combatOrchestrator.getPlayerCombat(channelId, playerId);

            if (combat) {
                const { attackerId, defenderId } = combat;

                const isAttacker = attackerId === playerId;
                const isDefender = defenderId === playerId;

                if (!isAttacker && !isDefender) return;

                const winnerId = isAttacker ? defenderId : attackerId;

                this.combatLifecycleService.handlePlayerVictory(channelId, attackerId, defenderId, winnerId);
            }
        }
    }

    private handleEvasionSuccess(event: CombatEvasionSuccessEvent): void {
        const { channelId, attackerId, defenderId } = event;
        this.combatLifecycleService.handleEvasionSuccess(channelId, attackerId, defenderId);
    }
}
