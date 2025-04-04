import {
    CombatAttackMissEvent,
    CombatAttackSuccessEvent,
    CombatEvasionFailureEvent,
    CombatEvasionSuccessEvent,
} from '@app/modules/live-session/events/event-payloads';
import { CombatEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { CombatLifecycleService } from './combat-lifecycle.service';

/**
 * Service that listens to and handles all combat-related events
 */
@Injectable()
export class CombatEventListenerService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(CombatEventListenerService.name);
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'combat-event-listener';

    constructor(
        private readonly eventBus: EventBusService,
        @Inject(CombatLifecycleService) private readonly combatLifecycleService: CombatLifecycleService,
        @Inject(PlayerManager) private readonly playerManager: PlayerManager,
    ) {}

    onModuleInit() {
        this.logger.log('Initializing combat event listeners');
        this.subscribeToEvents();
    }

    onModuleDestroy() {
        this.logger.log('Destroying combat event listeners');
        this.cleanupEventListeners();
    }

    private subscribeToEvents() {
        const attackSuccessSub = this.eventBus.on(CombatEventType.AttackSuccess, this.handleAttackSuccess.bind(this), this.subscriberId);
        const attackMissSub = this.eventBus.on(CombatEventType.AttackMiss, this.handleAttackMiss.bind(this), this.subscriberId);
        const evasionSuccessSub = this.eventBus.on(CombatEventType.EvasionSuccess, this.handleEvasionSuccess.bind(this), this.subscriberId);
        const evasionFailureSub = this.eventBus.on(CombatEventType.EvasionFailure, this.handleEvasionFailure.bind(this), this.subscriberId);

        this.eventSubscriptions.add(attackSuccessSub);
        this.eventSubscriptions.add(attackMissSub);
        this.eventSubscriptions.add(evasionSuccessSub);
        this.eventSubscriptions.add(evasionFailureSub);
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

    private handleAttackMiss(payload: CombatAttackMissEvent): void {
        this.logger.debug(`Attack miss: ${JSON.stringify(payload)}`);
        // No need to check for victory conditions on a miss
    }

    private handleEvasionSuccess(payload: CombatEvasionSuccessEvent): void {
        const { channelId, attackerId, defenderId, playerId } = payload;
        this.combatLifecycleService.handleEvasionSuccess(channelId, attackerId, defenderId, playerId);
    }

    private handleEvasionFailure(payload: CombatEvasionFailureEvent): void {
        this.logger.debug(`Evasion failure: ${JSON.stringify(payload)}`);
        // Continue combat as normal after evasion failure
    }
}
