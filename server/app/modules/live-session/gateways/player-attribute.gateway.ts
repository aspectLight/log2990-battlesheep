import { PlayerAttributesUpdatedEvent } from '@app/modules/live-session/events/payloads/player.event-payload';
import { PlayerEventType } from '@app/modules/live-session/events/types/player.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerAttributeUpdatedEventDto } from '@common/dto/live-session/events/player.event.dto';
import { PlayerSocketEvent } from '@common/dto/live-session/player.event-type';
import { Injectable, Logger } from '@nestjs/common';
import { OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

/**
 * Gateway for handling player attribute updates via WebSockets
 */
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerAttributeGateway implements OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerAttributeGateway.name);

    constructor(private readonly eventBus: EventBusService) {
        this.eventBus.on(PlayerEventType.AttributeUpdated, (event: PlayerAttributesUpdatedEvent) => {
            this.handleAttributeUpdate(event);
        });
    }

    afterInit(): void {
        this.logger.log('PlayerAttributeGateway initialized');
    }

    private handleAttributeUpdate(event: PlayerAttributesUpdatedEvent): void {
        this.logger.debug(
            `Handling attribute update for player ${event.playerId} in channel ${event.channelId}: ${event.attributeType} -> ${event.newValue}`,
        );

        const dto: PlayerAttributeUpdatedEventDto = {
            channelId: event.channelId,
            playerId: event.playerId,
            attributeType: event.attributeType,
            newValue: event.newValue,
        };

        this.server.to(event.channelId).emit(PlayerSocketEvent.AttributeUpdated, dto);
    }
}
