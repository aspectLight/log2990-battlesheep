import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { CombatEndedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { CombatSocketEvent } from '@common/dtos/combat-event.dto';

/**
 * Gateway responsible for handling combat end events and emitting turn changes to clients
 */
@WebSocketGateway({ cors: true })
@Injectable()
export class CombatEndGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(CombatEndGateway.name);
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'combat-end-gateway';

    constructor(private readonly eventBus: EventBusService) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private setupEventListeners(): void {
        this.eventSubscriptions.add(this.eventBus.on(CombatEventType.CombatEnded, this.handleCombatEnded.bind(this), this.subscriberId));
    }

    private handleCombatEnded(event: CombatEndedEvent): void {
        const { channelId, attackerId, defenderId, endReason, winnerId, loserId } = event;

        const combatRoomId = `${channelId}:${attackerId}:${defenderId}`;

        this.server.to(combatRoomId).emit(CombatSocketEvent.Completed, {
            channelId,
            winnerId,
            loserId,
            endReason,
        });
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
        this.logger.log('Combat end event listeners cleaned up');
    }
}
