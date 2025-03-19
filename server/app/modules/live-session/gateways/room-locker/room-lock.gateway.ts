import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { countCompletedParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import {
    RoomFailureReason,
    RoomLockStatusChangedDto,
    ToggleRoomLockRequestDto,
    ToggleRoomLockResponseDto,
    WaitingRoomEvent,
} from '@common/dtos/room-event.dto';

/**
 * @interface LockOperationResult
 * @description Result of a room lock operation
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
export class RoomLockGateway implements OnGatewayInit, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(RoomLockGateway.name);

    constructor(
        @Inject(SessionRegistryService) private readonly sessionRegistry: SessionRegistryService,
        @Inject(WaitingRoomService) private readonly waitingRoomService: WaitingRoomService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.LockRoom)
    handleLockRoom(@ConnectedSocket() client: Socket, @MessageBody() data: ToggleRoomLockRequestDto): ToggleRoomLockResponseDto {
        try {
            this.logger.log(`Lock room request from ${client.id} for room ${data.roomId}`);
            return this.executeLockRoom(client.id, data.roomId);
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
            return this.executeUnlockRoom(client.id, data.roomId);
        } catch (error) {
            this.handleError('Error unlocking room', error);
            return {
                success: false,
                isLocked: true,
            };
        }
    }

    onModuleInit(): void {
        try {
            this.logger.log('Room Lock Gateway initializing');
        } catch (error) {
            this.handleError('Error during Room Lock Gateway initialization', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.logger.log('Room Lock Gateway shutting down');
        } catch (error) {
            this.handleError('Error during Room Lock Gateway cleanup', error);
        }
    }

    afterInit(): void {
        this.logger.log('Room Lock Gateway initialized');
    }

    private executeUnlockRoom(clientId: string, roomId: string): ToggleRoomLockResponseDto {
        const result = this.processRoomLock(clientId, roomId, false);

        if (result.success) {
            this.broadcastLockStatusChange(roomId, false);
            this.logger.log(`Room ${roomId} has been unlocked by ${clientId}`);
        } else {
            this.logger.warn(`Failed to unlock room ${roomId}: ${result.errorReason}`);
        }

        return {
            success: result.success,
            isLocked: result.isLocked,
        };
    }

    private executeLockRoom(clientId: string, roomId: string): ToggleRoomLockResponseDto {
        const result = this.processRoomLock(clientId, roomId, true);

        if (result.success) {
            this.broadcastLockStatusChange(roomId, true);
            this.logger.log(`Room ${roomId} has been locked by ${clientId}`);
        } else {
            this.logger.warn(`Failed to lock room ${roomId}: ${result.errorReason}`);
        }

        return {
            success: result.success,
            isLocked: result.isLocked,
        };
    }

    private processRoomLock(clientId: string, roomId: string, lock: boolean): LockOperationResult {
        const lobby = this.fetchLobby(roomId);
        if (!lobby) {
            return this.createRoomNotFoundResult();
        }

        if (!this.isClientRoomHost(clientId, lobby)) {
            return this.createNotAdminResult(lobby);
        }

        return lock ? this.handleRoomLock(roomId) : this.handleRoomUnlock(roomId, lobby);
    }

    private fetchLobby(roomId: string): GameLobby | null {
        return this.sessionRegistry.getSession(roomId) as GameLobby | null;
    }

    private isClientRoomHost(clientId: string, lobby: GameLobby): boolean {
        return lobby.hostId === clientId;
    }

    private createRoomNotFoundResult(): LockOperationResult {
        return {
            success: false,
            isLocked: false,
            errorReason: RoomFailureReason.RoomNotFound,
        };
    }

    private createNotAdminResult(lobby: GameLobby): LockOperationResult {
        return {
            success: false,
            isLocked: !!lobby.isLocked,
            errorReason: RoomFailureReason.NotAdmin,
        };
    }

    private handleRoomLock(roomId: string): LockOperationResult {
        const locked = this.waitingRoomService.lockLobby(roomId);
        return {
            success: locked,
            isLocked: true,
        };
    }

    private handleRoomUnlock(roomId: string, lobby: GameLobby): LockOperationResult {
        const completedPlayersCount = countCompletedParticipants(lobby.players);

        if (this.isRoomAtCapacity(completedPlayersCount, lobby.maxPlayers, roomId)) {
            return this.createCapacityReachedResult();
        }

        return this.performRoomUnlock(roomId);
    }

    private isRoomAtCapacity(completedPlayersCount: number, maxPlayers: number, roomId: string): boolean {
        const atCapacity = completedPlayersCount >= maxPlayers;

        if (atCapacity) {
            this.logger.log(`Cannot unlock room ${roomId}: ${completedPlayersCount} completed players, max is ${maxPlayers}`);
        }

        return atCapacity;
    }

    private createCapacityReachedResult(): LockOperationResult {
        return {
            success: false,
            isLocked: true,
        };
    }

    private performRoomUnlock(roomId: string): LockOperationResult {
        const unlocked = this.waitingRoomService.unlockLobby(roomId);
        return {
            success: unlocked,
            isLocked: !unlocked,
        };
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
