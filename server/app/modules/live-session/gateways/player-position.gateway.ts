import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerMovementFacadeService } from '@app/modules/live-session/services/player-movement-facade.service';

import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import {
    MovementCompletionDto,
    PlayerMovementRequestDto,
    PlayerMovementResponseDto,
    PlayerPositionEventDto,
    PlayerSocketEvent,
} from '@common/dto/player-event.dto';

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerPositionGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerPositionGateway.name);
    private readonly playerSockets = new Map<string, string>();
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'player-position-gateway';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly playerMovementService: PlayerMovementFacadeService,
    ) {}

    @SubscribeMessage(PlayerSocketEvent.MoveToPosition)
    handleMoveToPosition(@ConnectedSocket() client: Socket, @MessageBody() data: PlayerMovementRequestDto): PlayerMovementResponseDto {
        try {
            const playerId = client.id;
            const { channelId, destination } = data;

            this.logger.log(`Player ${playerId} requested to move to position: row ${destination.row}, col ${destination.col}`);

            const validationResult = this.validateMovementRequest(playerId, data);
            if (!validationResult.isValid) {
                this.logger.warn(`Movement request rejected: ${validationResult.message}`);
                return { success: false };
            }

            this.playerSockets.set(playerId, client.id);

            const success = this.processMovementRequest(channelId, playerId, destination);

            return { success };
        } catch (error) {
            this.handleError('Error processing movement request', error);
            return { success: false };
        }
    }

    onModuleInit(): void {
        try {
            this.setupEventListeners();
            this.logger.log('Player position event listeners set up');
        } catch (error) {
            this.handleError('Failed to initialize player position event listeners', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.cleanupEventListeners();
            this.logger.log('Player position gateway cleaned up');
        } catch (error) {
            this.handleError('Error during player position gateway cleanup', error);
        }
    }

    private validateMovementRequest(playerId: string, data: PlayerMovementRequestDto): { isValid: boolean; message?: string } {
        if (!playerId) {
            return { isValid: false, message: 'No socket ID available' };
        }

        if (!data.channelId) {
            return { isValid: false, message: 'Missing channelId' };
        }

        if (!data.destination || typeof data.destination.row !== 'number' || typeof data.destination.col !== 'number') {
            return { isValid: false, message: 'Invalid destination coordinates' };
        }

        return { isValid: true };
    }

    private processMovementRequest(channelId: string, playerId: string, destination: { row: number; col: number }): boolean {
        try {
            const moveResult = this.playerMovementService.movePlayer(channelId, playerId, destination);

            if (!moveResult) {
                this.logger.warn(`Movement failed for player ${playerId} to destination: row ${destination.row}, col ${destination.col}`);
                return false;
            }

            this.logger.log(`Movement request accepted for player ${playerId}`);
            return true;
        } catch (error) {
            this.handleError(`Error in player movement service for player ${playerId}`, error);
            return false;
        }
    }

    private setupEventListeners(): void {
        this.subscribeToPositionUpdatedEvents();
        this.subscribeToMovementCompletedEvents();
    }

    private subscribeToPositionUpdatedEvents(): void {
        const positionUpdatedSub = this.eventBus.on(PlayerEventType.PositionUpdated, this.handlePlayerPositionUpdated.bind(this), this.subscriberId);
        this.eventSubscriptions.add(positionUpdatedSub);
        this.logger.debug('Subscribed to player position updated events');
    }

    private subscribeToMovementCompletedEvents(): void {
        const movementCompletedSub = this.eventBus.on(PlayerEventType.MovementCompleted, this.handleMovementCompleted.bind(this), this.subscriberId);
        this.eventSubscriptions.add(movementCompletedSub);
        this.logger.debug('Subscribed to movement completed events');
    }

    private handlePlayerPositionUpdated(event: PlayerPositionUpdatedEvent): void {
        try {
            const positionUpdateDto = this.createPositionUpdateDto(event);
            this.broadcastPositionUpdate(event.channelId, positionUpdateDto);

            this.logger.log(
                `Broadcast position update for player ${positionUpdateDto.playerId} ` +
                    `in channel ${positionUpdateDto.channelId}, type: ${positionUpdateDto.updateType}`,
            );
        } catch (error) {
            this.handleError(`Error handling position update for player ${event.playerId}`, error);
        }
    }

    private createPositionUpdateDto(event: PlayerPositionUpdatedEvent): PlayerPositionEventDto {
        return {
            channelId: event.channelId,
            playerId: event.playerId,
            positionUpdate: event.positionUpdate,
            updateType: event.updateType,
        };
    }

    private broadcastPositionUpdate(channelId: string, updateDto: PlayerPositionEventDto): void {
        this.server.to(channelId).emit(PlayerSocketEvent.PositionUpdated, updateDto);
    }

    private handleMovementCompleted(event: MovementCompletedEvent): void {
        try {
            const completionDto = this.createMovementCompletionDto(event);
            this.notifyMovementCompletion(event.channelId, event.playerId, completionDto);
        } catch (error) {
            this.handleError(`Error handling movement completion for player ${event.playerId}`, error);
        }
    }

    private createMovementCompletionDto(event: MovementCompletedEvent): MovementCompletionDto {
        const { channelId, playerId, finalPosition, possiblePositions } = event;

        return {
            channelId,
            playerId,
            finalPosition: {
                row: finalPosition.row,
                col: finalPosition.col,
            },
            possiblePositions,
        };
    }

    private notifyMovementCompletion(channelId: string, playerId: string, completionDto: MovementCompletionDto): void {
        const socketId = this.playerSockets.get(playerId);

        if (socketId) {
            this.server.to(socketId).emit(PlayerSocketEvent.MovementComplete, completionDto);
            this.logger.log(`Notified player ${playerId} of movement completion to ${JSON.stringify(completionDto.finalPosition)}`);
            this.playerSockets.delete(playerId);
        } else {
            this.server.to(channelId).emit(PlayerSocketEvent.MovementComplete, completionDto);
            this.logger.warn(`Player socket not found, broadcasting movement completion to channel ${channelId}`);
        }
    }

    private cleanupEventListeners(): void {
        try {
            this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
            this.eventSubscriptions.clear();
            this.eventBus.unsubscribeAll(this.subscriberId);
            this.logger.log('Cleaned up all player position event subscriptions');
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
