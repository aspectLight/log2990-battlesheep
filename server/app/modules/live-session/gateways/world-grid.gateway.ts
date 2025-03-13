import { BoardUpdatedEventDto } from '@app/modules/live-session/dto/events/world-grid.event.dto';
import { WorldGridEvent } from '@app/modules/live-session/dto/world.event-type';
import { BoardChangedEvent } from '@app/modules/live-session/events/payloads/board.event-payload';
import { WorldGridEventType } from '@app/modules/live-session/events/types/board.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { Injectable, Logger } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@Injectable()
@WebSocketGateway({
    cors: true,
})
export class WorldGridGateway {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(WorldGridGateway.name);

    constructor(private readonly eventBus: EventBusService) {
        this.setupEventListeners();
    }

    private setupEventListeners(): void {
        this.eventBus.on(WorldGridEventType.BoardChanged, (event: BoardChangedEvent) => {
            const boardUpdate: BoardUpdatedEventDto = {
                channelId: event.channelId,
                operationType: event.operationType,
                targetElement: event.targetElement,
            };

            this.server.to(event.channelId).emit(WorldGridEvent.GridUpdated, boardUpdate);
            this.logger.debug(`Broadcasted board update to channel ${event.channelId}`);
        });
    }
}
