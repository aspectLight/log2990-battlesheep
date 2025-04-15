import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { AvatarValidationResult } from '@app/modules/live-session/interfaces/validation-result.interface';
import { AvatarManagerService } from '@app/modules/live-session/services/avatar-manager/avatar-manager.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import {
    AvatarClaimCountChangedDto,
    ClaimAvatarRequestDto,
    ClaimAvatarResponseDto,
    RoomFailureReason,
    WaitingRoomEvent,
} from '@common/dtos/room-event.dto';
import { Avatar } from '@common/enums/avatar.enum';

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class AvatarClaimGateway {
    @WebSocketServer() private readonly server: Server;
    private readonly playerAvatarMap = new Map<string, Map<string, Avatar>>();

    constructor(
        private readonly sessionRegistry: SessionRegistryService,
        private readonly avatarManager: AvatarManagerService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.ClaimAvatar)
    handleClaimAvatar(@ConnectedSocket() client: Socket, @MessageBody() data: ClaimAvatarRequestDto): ClaimAvatarResponseDto {
        const { roomId, playerAvatar } = data;
        const playerId = client.id;

        const validationResult = this.validateRoomAndAvatar(roomId, playerId, playerAvatar);
        if (!validationResult.isValid) {
            return { success: false, reason: validationResult.reason };
        }

        const claimed = this.processAvatarClaim(roomId, playerId, playerAvatar);
        if (!claimed) {
            return { success: false, reason: RoomFailureReason.ServerError };
        }

        this.broadcastUpdates(roomId);
        return { success: true };
    }

    private broadcastAvailableAvatars(roomId: string): void {
        const availableAvatars = this.avatarManager.getAvailableAvatars(roomId);
        this.server.to(roomId).emit(WaitingRoomEvent.AvailableCharactersChanged, {
            roomId,
            avatars: availableAvatars,
        });
    }

    private broadcastAvatarClaimCount(roomId: string): void {
        const availableAvatars = this.avatarManager.getAvailableAvatars(roomId);

        const payload: AvatarClaimCountChangedDto = {
            roomId,
            avatars: availableAvatars,
        };

        this.server.to(roomId).emit(WaitingRoomEvent.AvatarClaimCountChanged, payload);
    }

    private isAvatarAvailableForPlayer(roomId: string, playerId: string, avatar: Avatar): boolean {
        // Using || instead of ?? here as we're performing boolean operations to check if any condition is true, not handling null/undefined cases
        // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
        return this.avatarManager.isAvatarAvailable(roomId, avatar) || this.isAvatarClaimedByPlayer(roomId, playerId, avatar);
    }

    private isAvatarClaimedByPlayer(roomId: string, playerId: string, avatar: Avatar): boolean {
        const roomMap = this.playerAvatarMap.get(roomId);
        return roomMap !== undefined && roomMap.get(playerId) === avatar;
    }

    private releasePlayerAvatar(roomId: string, playerId: string): void {
        const roomMap = this.playerAvatarMap.get(roomId);
        if (!roomMap) return;

        const currentAvatar = roomMap.get(playerId);
        if (!currentAvatar) return;

        this.avatarManager.releaseAvatar(roomId, currentAvatar);
        roomMap.delete(playerId);
    }

    private claimAvatarForPlayer(roomId: string, playerId: string, avatar: Avatar): boolean {
        this.ensureRoomMapExists(roomId);

        const claimed = this.avatarManager.claimAvatar(roomId, avatar);
        if (!claimed) return false;

        this.trackPlayerAvatar(roomId, playerId, avatar);
        return true;
    }

    private ensureRoomMapExists(roomId: string): void {
        if (!this.playerAvatarMap.has(roomId)) {
            this.playerAvatarMap.set(roomId, new Map<string, Avatar>());
        }
    }

    private trackPlayerAvatar(roomId: string, playerId: string, avatar: Avatar): void {
        const roomMap = this.playerAvatarMap.get(roomId);
        roomMap.set(playerId, avatar);
    }

    private validateRoomAndAvatar(roomId: string, playerId: string, avatar: Avatar): AvatarValidationResult {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) return { isValid: false, reason: RoomFailureReason.RoomNotFound };
        if (!this.isAvatarAvailableForPlayer(roomId, playerId, avatar)) return { isValid: false, reason: RoomFailureReason.AvatarAlreadyClaimed };
        return { isValid: true };
    }

    private processAvatarClaim(roomId: string, playerId: string, avatar: Avatar): boolean {
        this.releasePlayerAvatar(roomId, playerId);
        return this.claimAvatarForPlayer(roomId, playerId, avatar);
    }

    private broadcastUpdates(roomId: string): void {
        this.broadcastAvailableAvatars(roomId);
        this.broadcastAvatarClaimCount(roomId);
    }
}
