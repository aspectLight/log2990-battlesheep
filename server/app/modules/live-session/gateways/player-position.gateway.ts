import { PlayerPositionEventDto, PlayerPossibleMovesDto } from '@app/modules/live-session/dto/events/player.event.dto';
import { PlayerSocketEvent } from '@app/modules/live-session/dto/player.event-type';
import { CurrentPlayerChangedEvent } from '@app/modules/live-session/events/payloads/game-turn.event-payload';
import { PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/payloads/player.event-payload';
import { GameTurnEventType } from '@app/modules/live-session/events/types/game-turn.event-type';
import { PlayerEventType } from '@app/modules/live-session/events/types/player.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerMovementService } from '@app/modules/live-session/services/player-movement.service';
import { Injectable, Logger } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

/**
 * Gateway responsible for broadcasting player position events to clients
 */
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerPositionGateway {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerPositionGateway.name);

    constructor(
        private readonly eventBus: EventBusService,
        private readonly playerMovementService: PlayerMovementService,
    ) {
        this.setupEventListeners();
    }

    /**
     * Set up event listeners for player position events
     */
    private setupEventListeners(): void {
        this.eventBus.on(PlayerEventType.PositionUpdated, (event: PlayerPositionUpdatedEvent) => {
            this.handlePlayerPositionUpdated(event);
        });

        this.eventBus.on(GameTurnEventType.CurrentPlayerChanged, (event: CurrentPlayerChangedEvent) => {
            this.handleCurrentPlayerChanged(event);
        });
    }

    /**
     * Handle player position update event and broadcast to clients
     * Uses PlayerPositionEventDto for broadcasting to clients
     */
    private handlePlayerPositionUpdated(event: PlayerPositionUpdatedEvent): void {
        const positionUpdateDto: PlayerPositionEventDto = {
            channelId: event.channelId,
            playerId: event.playerId,
            positionUpdate: event.positionUpdate,
            updateType: event.updateType,
        };

        this.server.to(event.channelId).emit(PlayerSocketEvent.PositionUpdated, positionUpdateDto);

        this.logger.log(
            `Broadcast position update for player ${positionUpdateDto.playerId} ` +
                `in channel ${positionUpdateDto.channelId}, type: ${positionUpdateDto.updateType}`,
        );
    }

    /**
     * Handle current player changed event and broadcast possible moves to clients
     */
    private handleCurrentPlayerChanged(event: CurrentPlayerChangedEvent): void {
        const { channelId, playerId } = event;

        const possiblePositions = this.playerMovementService.calculatePossibleMovesForPlayer(channelId, playerId);

        if (possiblePositions.length > 0) {
            const possibleMovesDto: PlayerPossibleMovesDto = {
                channelId,
                playerId,
                possiblePositions,
            };

            this.server.to(channelId).emit(PlayerSocketEvent.PossibleMoves, possibleMovesDto);

            this.logger.log(`Broadcast ${possiblePositions.length} possible moves for player ${playerId} in channel ${channelId}`);
        } else {
            this.logger.warn(`No possible moves to broadcast for player ${playerId} in channel ${channelId}`);
        }
    }
}
