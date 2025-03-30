import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { BoardChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { WorldGridEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { BoardUpdatedEventDto, WorldGridEvent } from '@common/dtos/board-event.dto';

@Injectable()
@WebSocketGateway({
    cors: true,
})
export class WorldGridGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'world-grid-gateway';

    constructor(private readonly eventBus: EventBusService) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private setupEventListeners(): void {
        this.subscribeToBoardChangedEvents();
    }

    private subscribeToBoardChangedEvents(): void {
        const boardChangedSub = this.eventBus.on(WorldGridEventType.BoardChanged, this.handleBoardChangedEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(boardChangedSub);
    }

    private handleBoardChangedEvent(event: BoardChangedEvent): void {
        const boardUpdate = this.createBoardUpdateDto(event);
        this.broadcastBoardUpdate(event.channelId, boardUpdate);
    }

    private createBoardUpdateDto(event: BoardChangedEvent): BoardUpdatedEventDto {
        return {
            channelId: event.channelId,
            operationType: event.operationType,
            targetElement: event.targetElement,
        };
    }

    private broadcastBoardUpdate(channelId: string, boardUpdate: BoardUpdatedEventDto): void {
        this.server.to(channelId).emit(WorldGridEvent.GridUpdated, boardUpdate);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }
}
