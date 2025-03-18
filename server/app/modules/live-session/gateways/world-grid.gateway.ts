import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';

import { BoardChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { WorldGridEventType } from '@app/modules/live-session/events/event-types';
import { BoardUpdatedEventDto, WorldGridEvent } from '@common/dtos/board-event.dto';

@Injectable()
@WebSocketGateway({
    cors: true,
})
export class WorldGridGateway implements OnGatewayInit, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(WorldGridGateway.name);
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'world-grid-gateway';

    constructor(private readonly eventBus: EventBusService) {}

    onModuleInit(): void {
        this.setupEventListeners();
        this.logger.log('World grid event listeners set up');
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
        this.logger.log('World grid event listeners cleaned up');
    }

    afterInit(): void {
        this.logger.log('WorldGridGateway initialized');
    }

    private setupEventListeners(): void {
        try {
            this.subscribeToBoardChangedEvents();
        } catch (error) {
            this.handleError('Failed to set up event listeners', error);
        }
    }

    private subscribeToBoardChangedEvents(): void {
        const boardChangedSub = this.eventBus.on(WorldGridEventType.BoardChanged, this.handleBoardChangedEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(boardChangedSub);
        this.logger.debug('Subscribed to board changed events');
    }

    private handleBoardChangedEvent(event: BoardChangedEvent): void {
        try {
            const boardUpdate: BoardUpdatedEventDto = this.createBoardUpdateDto(event);
            this.broadcastBoardUpdate(event.channelId, boardUpdate);
        } catch (error) {
            this.handleError(`Error handling board changed event for channel ${event.channelId}`, error);
        }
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
        this.logger.debug(`Broadcasted board update to channel ${channelId}`);
    }

    private cleanupEventListeners(): void {
        try {
            this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
            this.eventSubscriptions.clear();
            this.eventBus.unsubscribeAll(this.subscriberId);
            this.logger.log('Cleaned up all event subscriptions');
        } catch (error) {
            this.handleError('Error cleaning up event listeners', error);
        }
    }

    private handleError(message: string, error: unknown): void {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`${message}: ${errorMessage}`);

        if (error instanceof Error && error.stack) {
            this.logger.error(error.stack);
        } else {
            this.logger.error('No stack trace available');
        }
    }
}
