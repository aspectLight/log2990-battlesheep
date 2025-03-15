import { BoardChangedEvent } from '@app/modules/live-session/events/payloads/board.event-payload';
import { WorldGridEventType } from '@app/modules/live-session/events/types/board.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { BoardUpdatedEventDto } from '@common/dto/live-session/events/world-grid.event.dto';
import { WorldGridEvent } from '@common/dto/live-session/world.event-type';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@Injectable()
@WebSocketGateway({
    cors: true,
})
export class WorldGridGateway implements OnGatewayInit, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(WorldGridGateway.name);
    private readonly eventSubscriptions = new Set<{ unsubscribe: () => void }>();

    constructor(private readonly eventBus: EventBusService) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    afterInit(): void {
        this.logger.log('WorldGridGateway initialized');
    }

    private setupEventListeners(): void {
        const boardChangedSub = this.eventBus.on(
            WorldGridEventType.BoardChanged,
            (event: BoardChangedEvent) => {
                const boardUpdate: BoardUpdatedEventDto = {
                    channelId: event.channelId,
                    operationType: event.operationType,
                    targetElement: event.targetElement,
                };

                this.server.to(event.channelId).emit(WorldGridEvent.GridUpdated, boardUpdate);
                this.logger.debug(`Broadcasted board update to channel ${event.channelId}`);
            },
            'world-grid-gateway',
        );
        this.eventSubscriptions.add(boardChangedSub);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();

        this.eventBus.unsubscribeAll('world-grid-gateway');
        this.logger.log('Cleaned up all event subscriptions');
    }
}
