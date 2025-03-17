import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { RoomLockChangedPayload } from '@app/modules/live-session/events/event-payloads';
import { RoomEventType } from '@app/modules/live-session/events/event-types';
import { countCompletedParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import {
    RoomFailureReason,
    RoomLockStatusChangedDto,
    ToggleRoomLockRequestDto,
    ToggleRoomLockResponseDto,
    WaitingRoomEvent,
} from '@common/dto/room-event.dto';

/**
 * @interface LockOperationResult
 * @description
 */
interface LockOperationResult {
    readonly success: boolean;
    readonly isLocked: boolean;
    readonly errorReason?: RoomFailureReason;
}

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class RoomLockGateway implements OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(RoomLockGateway.name);

    constructor(
        private readonly dependencies: SessionDependencies,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly eventEmitter: EventEmitter2,
    ) {
        this.eventEmitter.on(RoomEventType.RoomLockChanged, this.handleRoomLockChanged.bind(this));
    }

    @SubscribeMessage(WaitingRoomEvent.LockRoom)
    handleLockRoom(@ConnectedSocket() client: Socket, @MessageBody() data: ToggleRoomLockRequestDto): ToggleRoomLockResponseDto {
        try {
            this.logger.log(`Lock room request from ${client.id} for room ${data.roomId}`);

            const result = this.processRoomLock(client.id, data.roomId, true);

            if (result.success) {
                this.emitRoomLockChanged(data.roomId, true);
                this.logger.log(`Room ${data.roomId} has been locked by ${client.id}`);
            } else {
                this.logger.warn(`Failed to lock room ${data.roomId}: ${result.errorReason}`);
            }

            return {
                success: result.success,
                isLocked: result.isLocked,
            };
        } catch (error) {
            this.handleError('Error locking room', error);
            return {
                success: false,
                isLocked: false,
            };
        }
    }

    @SubscribeMessage(WaitingRoomEvent.UnlockRoom)
    handleUnlockRoom(@ConnectedSocket() client: Socket, @MessageBody() data: ToggleRoomLockRequestDto): ToggleRoomLockResponseDto {
        try {
            this.logger.log(`Unlock room request from ${client.id} for room ${data.roomId}`);

            const result = this.processRoomLock(client.id, data.roomId, false);

            if (result.success) {
                this.emitRoomLockChanged(data.roomId, false);
                this.logger.log(`Room ${data.roomId} has been unlocked by ${client.id}`);
            } else {
                this.logger.warn(`Failed to unlock room ${data.roomId}: ${result.errorReason}`);
            }

            return {
                success: result.success,
                isLocked: result.isLocked,
            };
        } catch (error) {
            this.handleError('Error unlocking room', error);
            return {
                success: false,
                isLocked: true,
            };
        }
    }

    afterInit(): void {
        this.logger.log('Room Lock Gateway initialized');
    }

    private processRoomLock(clientId: string, roomId: string, lock: boolean): LockOperationResult {
        const lobby = this.dependencies.sessionRegistry.getSession(roomId);

        if (!lobby) {
            return {
                success: false,
                isLocked: false,
                errorReason: RoomFailureReason.RoomNotFound,
            };
        }

        if (lobby.hostId !== clientId) {
            return {
                success: false,
                isLocked: !!lobby.isLocked,
                errorReason: RoomFailureReason.NotAdmin,
            };
        }

        if (lock) {
            const locked = this.waitingRoomService.lockLobby(roomId);
            return {
                success: locked,
                isLocked: true,
            };
        } else {
            const completedPlayersCount = countCompletedParticipants(lobby.players);
            if (completedPlayersCount >= lobby.maxPlayers) {
                this.logger.log(`Cannot unlock room ${roomId}: ${completedPlayersCount} completed players, max is ${lobby.maxPlayers}`);
                return {
                    success: false,
                    isLocked: true,
                };
            }

            const unlocked = this.waitingRoomService.unlockLobby(roomId);
            return {
                success: unlocked,
                isLocked: !unlocked,
            };
        }
    }

    private emitRoomLockChanged(roomId: string, isLocked: boolean): void {
        const payload: RoomLockChangedPayload = {
            type: RoomEventType.RoomLockChanged,
            channelId: roomId,
            isLocked,
        };

        this.eventEmitter.emit(RoomEventType.RoomLockChanged, payload);
        this.logger.log(`Emitted ${RoomEventType.RoomLockChanged} event for room ${roomId}, locked=${isLocked}`);
    }

    private handleRoomLockChanged(payload: RoomLockChangedPayload): void {
        const { channelId: roomId, isLocked } = payload;
        this.broadcastLockStatusChange(roomId, isLocked);
    }

    private broadcastLockStatusChange(roomId: string, isLocked: boolean): void {
        const notification: RoomLockStatusChangedDto = {
            roomId,
            isLocked,
        };
        this.server.to(roomId).emit(WaitingRoomEvent.RoomLockStatusChanged, notification);
        this.logger.log(`Broadcast lock status change for room ${roomId}: locked=${isLocked}`);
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
