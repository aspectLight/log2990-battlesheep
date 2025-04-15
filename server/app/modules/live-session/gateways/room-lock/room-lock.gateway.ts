import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';
import { RoomLockValidator } from '@app/modules/live-session/validators/room-lock/room-lock.validator';

import { RoomLockStatusChangedDto, ToggleRoomLockRequestDto, ToggleRoomLockResponseDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';

@Injectable()
@WebSocketGateway({ cors: true })
export class RoomLockGateway {
    @WebSocketServer() private readonly server: Server;

    constructor(
        private readonly sessionRegistry: SessionRegistryService,
        private readonly waitingRoomService: WaitingRoomService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.LockRoom)
    handleLockRoom(@ConnectedSocket() client: Socket, @MessageBody() data: ToggleRoomLockRequestDto): ToggleRoomLockResponseDto {
        return this.processLockOperation(client.id, data.roomId, true);
    }

    @SubscribeMessage(WaitingRoomEvent.UnlockRoom)
    handleUnlockRoom(@ConnectedSocket() client: Socket, @MessageBody() data: ToggleRoomLockRequestDto): ToggleRoomLockResponseDto {
        return this.processLockOperation(client.id, data.roomId, false);
    }

    private processLockOperation(clientId: string, roomId: string, isLocking: boolean): ToggleRoomLockResponseDto {
        const lobby = this.getLobby(roomId);
        const validationResult = RoomLockValidator.validateLockOperation(lobby, clientId, isLocking);

        if (!validationResult.isValid) {
            return {
                success: false,
                isLocked: validationResult.currentLockState,
            };
        }

        const operationSuccess = isLocking ? this.waitingRoomService.lockLobby(roomId) : this.waitingRoomService.unlockLobby(roomId);

        if (operationSuccess) {
            this.broadcastLockStatusChange(roomId, isLocking);
        }

        return {
            success: operationSuccess,
            isLocked: isLocking,
        };
    }

    private getLobby(roomId: string): GameLobby | null {
        return this.sessionRegistry.getSession(roomId) as GameLobby | null;
    }

    private broadcastLockStatusChange(roomId: string, isLocked: boolean): void {
        const notification: RoomLockStatusChangedDto = {
            roomId,
            isLocked,
        };
        this.server.to(roomId).emit(WaitingRoomEvent.RoomLockStatusChanged, notification);
    }
}
