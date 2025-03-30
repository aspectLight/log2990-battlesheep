import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerMovementFacadeService } from '@app/modules/live-session/services/player-movement-facade/player-movement-facade.service';

import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import {
    MovementCompletionDto,
    PlayerMovementRequestDto,
    PlayerMovementResponseDto,
    PlayerPositionEventDto,
    PlayerSocketEvent,
} from '@common/dtos/player-event.dto';

@Injectable()
@WebSocketGateway({ cors: true })
export class PlayerPositionGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly playerSockets = new Map<string, string>();
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'player-position-gateway';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly playerMovementService: PlayerMovementFacadeService,
    ) {}

    @SubscribeMessage(PlayerSocketEvent.MoveToPosition)
    handleMoveToPosition(@ConnectedSocket() client: Socket, @MessageBody() data: PlayerMovementRequestDto): PlayerMovementResponseDto {
        this.playerSockets.set(client.id, client.id);
        return { success: this.processMovement(data.channelId, client.id, data.destination) };
    }

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private setupEventListeners(): void {
        this.subscribeToPositionUpdates();
        this.subscribeToMovementCompleted();
    }

    private subscribeToPositionUpdates(): void {
        const sub = this.eventBus.on(PlayerEventType.PositionUpdated, this.handlePlayerPositionUpdated.bind(this), this.subscriberId);
        this.eventSubscriptions.add(sub);
    }

    private subscribeToMovementCompleted(): void {
        const sub = this.eventBus.on(PlayerEventType.MovementCompleted, this.handleMovementCompleted.bind(this), this.subscriberId);
        this.eventSubscriptions.add(sub);
    }

    private processMovement(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        return this.playerMovementService.movePlayer(channelId, playerId, destination);
    }

    private handlePlayerPositionUpdated(event: PlayerPositionUpdatedEvent): void {
        const dto = this.createPositionUpdateDto(event);
        this.server.to(event.channelId).emit(PlayerSocketEvent.PositionUpdated, dto);
    }

    private createPositionUpdateDto(event: PlayerPositionUpdatedEvent): PlayerPositionEventDto {
        return {
            channelId: event.channelId,
            playerId: event.playerId,
            positionUpdate: event.positionUpdate,
            updateType: event.updateType,
        };
    }

    private handleMovementCompleted(event: MovementCompletedEvent): void {
        const dto = this.createMovementCompletionDto(event);
        this.notifyMovementCompletion(event.channelId, event.playerId, dto);
    }

    private createMovementCompletionDto(event: MovementCompletedEvent): MovementCompletionDto {
        return {
            channelId: event.channelId,
            playerId: event.playerId,
            finalPosition: {
                row: event.finalPosition.row,
                col: event.finalPosition.col,
            },
        };
    }

    private notifyMovementCompletion(channelId: string, playerId: string, dto: MovementCompletionDto): void {
        const socketId = this.playerSockets.get(playerId);
        if (!socketId) {
            this.server.to(channelId).emit(PlayerSocketEvent.MovementComplete, dto);
            return;
        }

        this.notifySpecificPlayer(socketId, playerId, dto);
    }

    private notifySpecificPlayer(socketId: string, playerId: string, dto: MovementCompletionDto): void {
        this.server.to(socketId).emit(PlayerSocketEvent.MovementComplete, dto);
        this.playerSockets.delete(playerId);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }
}
