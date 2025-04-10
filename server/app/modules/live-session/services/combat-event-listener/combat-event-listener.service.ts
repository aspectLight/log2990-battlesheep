import { CombatAttackSuccessEvent, CombatEvasionSuccessEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/events.interfaces';
import { CombatLifecycleService } from '@app/modules/live-session/services/combat-lifecycle/combat-lifecycle.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Inject, Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

@Injectable()
export class CombatEventListenerService implements OnModuleInit, OnModuleDestroy {
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'combat-event-listener';

    constructor(
        private readonly eventBus: EventBusService,
        @Inject(CombatLifecycleService) private readonly combatLifecycleService: CombatLifecycleService,
        @Inject(PlayerManager) private readonly playerManager: PlayerManager,
    ) {}

    onModuleInit() {
        this.subscribeToEvents();
    }

    onModuleDestroy() {
        this.cleanupEventListeners();
    }

    private subscribeToEvents() {
        const attackSuccessSub = this.eventBus.on(CombatEventType.AttackSuccess, this.handleAttackSuccess.bind(this), this.subscriberId);
        const evasionSuccessSub = this.eventBus.on(CombatEventType.EvasionSuccess, this.handleEvasionSuccess.bind(this), this.subscriberId);

        this.eventSubscriptions.add(attackSuccessSub);
        this.eventSubscriptions.add(evasionSuccessSub);
    }

    private cleanupEventListeners() {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private handleAttackSuccess(payload: CombatAttackSuccessEvent): void {
        const { channelId, attackerId, defenderId } = payload;

        const defender = this.playerManager.getPlayer(channelId, defenderId);

        if (!defender) {
            return;
        }

        if (defender.attributes[Attribute.Health] <= 0) {
            this.combatLifecycleService.handlePlayerVictory(channelId, attackerId, defenderId, attackerId);
        }
    }

    private handleEvasionSuccess(payload: CombatEvasionSuccessEvent): void {
        const { channelId, attackerId, defenderId, playerId } = payload;
        this.combatLifecycleService.handleEvasionSuccess(channelId, attackerId, defenderId, playerId);
    }
}
