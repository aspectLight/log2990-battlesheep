import { CurrentPlayerChangedEvent } from '@app/modules/live-session/events/payloads/game-turn.event-payload';
import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/payloads/player.event-payload';
import { GameTurnEventType } from '@app/modules/live-session/events/types/game-turn.event-type';
import { PlayerEventType } from '@app/modules/live-session/events/types/player.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerMovementService } from '@app/modules/live-session/services/player-movement.service';
import { PlayerPositionEventDto, PlayerPossibleMovesDto } from '@common/dto/live-session/events/player.event.dto';
import { PlayerSocketEvent } from '@common/dto/live-session/player.event-type';
import { PlayerMovementRequestDto } from '@common/dto/live-session/requests/player-action.request.dto';
import { MovementCompletionDto, PlayerMovementResponseDto } from '@common/dto/live-session/responses/player-action.response.dto';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/**
 * Gateway responsible for handling player position events
 */
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerPositionGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerPositionGateway.name);
    private readonly playerSockets = new Map<string, string>();
    private readonly eventSubscriptions = new Set<{ unsubscribe: () => void }>();

    constructor(
        private readonly eventBus: EventBusService,
        private readonly playerMovementService: PlayerMovementService,
    ) {}

    /**
     * Handle player movement request
     * Gets player ID from socket and processes movement request
     */
    @SubscribeMessage(PlayerSocketEvent.MoveToPosition)
    handleMoveToPosition(@ConnectedSocket() client: Socket, @MessageBody() data: PlayerMovementRequestDto): PlayerMovementResponseDto {
        const playerId = client.id;
        const { channelId, destination } = data;

        this.logger.log(`Player ${playerId} requested to move to position: row ${destination.row}, col ${destination.col}`);

        if (!playerId) {
            this.logger.warn('Movement request rejected: No socket ID available');
            return { success: false };
        }

        this.playerSockets.set(playerId, client.id);

        const moveResult = this.playerMovementService.movePlayer(channelId, playerId, destination);

        if (!moveResult) {
            this.logger.warn(`Movement failed for player ${playerId} to destination: row ${destination.row}, col ${destination.col}`);
            return { success: false };
        }

        this.logger.log(`Movement request accepted for player ${playerId}`);
        return { success: true };
    }

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    /**
     * Set up event listeners for player position events
     */
    private setupEventListeners(): void {
        const positionUpdatedSub = this.eventBus.on(
            PlayerEventType.PositionUpdated,
            (event: PlayerPositionUpdatedEvent) => {
                this.handlePlayerPositionUpdated(event);
            },
            'player-position-gateway',
        );
        this.eventSubscriptions.add(positionUpdatedSub);

        const currentPlayerChangedSub = this.eventBus.on(
            GameTurnEventType.CurrentPlayerChanged,
            (event: CurrentPlayerChangedEvent) => {
                this.handleCurrentPlayerChanged(event);
            },
            'player-position-gateway',
        );
        this.eventSubscriptions.add(currentPlayerChangedSub);

        const movementCompletedSub = this.eventBus.on(
            PlayerEventType.MovementCompleted,
            (event: MovementCompletedEvent) => {
                this.handleMovementCompleted(event);
            },
            'player-position-gateway',
        );
        this.eventSubscriptions.add(movementCompletedSub);
    }

    /**
     * Clean up all event subscriptions
     */
    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();

        this.eventBus.unsubscribeAll('player-position-gateway');
        this.logger.log('Cleaned up all event subscriptions');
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

        const possibleMovesDto: PlayerPossibleMovesDto = {
            channelId,
            playerId,
            possiblePositions,
        };

        this.server.to(channelId).emit(PlayerSocketEvent.PossibleMoves, possibleMovesDto);

        this.logger.log(`Broadcast ${possiblePositions.length} possible moves for player ${playerId} in channel ${channelId}`);
    }

    /**
     * Handle movement completion event and notify the specific player
     */
    private handleMovementCompleted(event: MovementCompletedEvent): void {
        const { channelId, playerId, finalPosition } = event;

        const responseDto: MovementCompletionDto = {
            channelId,
            playerId,
            finalPosition: {
                row: finalPosition.row,
                col: finalPosition.col,
            },
        };

        const possiblePositions = this.playerMovementService.calculatePossibleMovesForPlayer(channelId, playerId);

        const possibleMovesDto: PlayerPossibleMovesDto = {
            channelId,
            playerId,
            possiblePositions,
        };

        const socketId = this.playerSockets.get(playerId);

        if (socketId) {
            this.server.to(channelId).emit(PlayerSocketEvent.PossibleMoves, possibleMovesDto);
            this.server.to(socketId).emit(PlayerSocketEvent.MovementComplete, responseDto);
            this.logger.log(`Notified player ${playerId} of movement completion to ${JSON.stringify(finalPosition)}`);

            this.playerSockets.delete(playerId);
        } else {
            this.server.to(channelId).emit(PlayerSocketEvent.MovementComplete, responseDto);
            this.logger.warn(`Player socket not found, broadcasting movement completion to channel ${channelId}`);
        }
    }
}
