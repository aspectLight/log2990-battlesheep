import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { Injectable, Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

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
 * @description Result of a room lock operation
 */
interface LockOperationResult {
    readonly success: boolean;
    readonly isLocked: boolean;
    readonly errorReason?: RoomFailureReason;
}

/**
 * @interface AutoLockResult
 * @description Result of an automatic room lock operation
 */
interface AutoLockResult {
    readonly wasLocked: boolean;
    readonly reason?: string;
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
    ) {}

    @SubscribeMessage(WaitingRoomEvent.LockRoom)
    handleLockRoom(@ConnectedSocket() client: Socket, @MessageBody() data: ToggleRoomLockRequestDto): ToggleRoomLockResponseDto {
        try {
            this.logger.log(`Lock room request from ${client.id} for room ${data.roomId}`);

            const result = this.processRoomLock(client.id, data.roomId, true);

            if (result.success) {
                this.broadcastLockStatusChange(data.roomId, true);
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
                this.broadcastLockStatusChange(data.roomId, false);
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

    /**
     * Checks if a room should be automatically locked because it's full
     * @param roomId The ID of the room to check
     * @returns Result indicating if the room was locked
     */
    checkAndAutoLockRoom(roomId: string): AutoLockResult {
        try {
            const lobby = this.dependencies.sessionRegistry.getSession(roomId);

            if (!lobby) {
                return {
                    wasLocked: false,
                    reason: 'Room not found',
                };
            }

            if (lobby.isLocked) {
                return {
                    wasLocked: false,
                    reason: 'Room already locked',
                };
            }

            const completedPlayersCount = countCompletedParticipants(lobby.players);
            if (completedPlayersCount >= lobby.maxPlayers) {
                this.logger.log(`Auto-locking room ${roomId}: ${completedPlayersCount}/${lobby.maxPlayers} players completed`);

                const locked = this.waitingRoomService.lockLobby(roomId);
                if (locked) {
                    this.broadcastLockStatusChange(roomId, true);
                    this.logger.log(`Room ${roomId} has been automatically locked (reached max players)`);
                    return { wasLocked: true };
                } else {
                    return {
                        wasLocked: false,
                        reason: 'Failed to lock room',
                    };
                }
            }

            return {
                wasLocked: false,
                reason: `Room not full (${completedPlayersCount}/${lobby.maxPlayers})`,
            };
        } catch (error) {
            this.handleError('Error in auto-lock check', error);
            return {
                wasLocked: false,
                reason: 'Error during auto-lock check',
            };
        }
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
