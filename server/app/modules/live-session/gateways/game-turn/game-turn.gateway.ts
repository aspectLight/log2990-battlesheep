import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';

import { CurrentPlayerChangedEvent, NextPlayerChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { GameTurnEventType } from '@app/modules/live-session/events/event-types';
import { GameSocketEvent } from '@common/dtos/game-event.dto';

@Injectable()
@WebSocketGateway({
    cors: true,
})
export class GameTurnGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'game-turn-gateway';

    constructor(private readonly eventBus: EventBusService) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private setupEventListeners(): void {
        this.eventSubscriptions.add(
            this.eventBus.on(GameTurnEventType.CurrentPlayerChanged, this.handleCurrentPlayerChangedEvent.bind(this), this.subscriberId),
        );

        this.eventSubscriptions.add(
            this.eventBus.on(GameTurnEventType.NextPlayerChanged, this.handleNextPlayerChangedEvent.bind(this), this.subscriberId),
        );
    }

    private handleCurrentPlayerChangedEvent(event: CurrentPlayerChangedEvent): void {
        const { channelId, playerId } = event;

        this.server.to(channelId).emit(GameSocketEvent.CurrentPlayerChanged, {
            channelId,
            playerId,
        });
    }

    private handleNextPlayerChangedEvent(event: NextPlayerChangedEvent): void {
        const { channelId, playerId } = event;

        this.server.to(channelId).emit(GameSocketEvent.NextPlayerChanged, {
            channelId,
            playerId,
        });
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }
}
