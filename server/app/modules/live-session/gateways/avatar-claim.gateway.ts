import { Injectable, Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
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
export class AvatarClaimGateway implements OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(AvatarClaimGateway.name);

    private readonly playerAvatarMap = new Map<string, Map<string, Avatar>>();

    constructor(
        private readonly dependencies: SessionDependencies,
        private readonly gatewayServices: GatewayServicesConfig,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.ClaimAvatar)
    handleClaimAvatar(@ConnectedSocket() client: Socket, @MessageBody() data: ClaimAvatarRequestDto): ClaimAvatarResponseDto {
        try {
            const { roomId, playerAvatar } = data;
            const playerId = client.id;
            this.logger.log(`Avatar claim request from ${playerId} for session ${roomId}, avatar: ${playerAvatar}`);

            const validationResult = this.validateRoomAndAvatar(roomId, playerId, playerAvatar);
            if (!validationResult.isValid) {
                return validationResult.response;
            }

            const claimResult = this.processAvatarClaim(roomId, playerId, playerAvatar);
            if (!claimResult.success) {
                return { success: false, reason: RoomFailureReason.ServerError };
            }

            this.broadcastUpdates(roomId);
            return { success: true };
        } catch (error) {
            this.handleError('Error claiming avatar', error);
            return { success: false, reason: RoomFailureReason.ServerError };
        }
    }

    afterInit(): void {
        this.logger.log('Avatar Claim Gateway initialized');
    }

    private broadcastAvailableAvatars(roomId: string): void {
        const availableAvatars = this.dependencies.avatarManager.getAvailableAvatars(roomId);
        this.server.to(roomId).emit(WaitingRoomEvent.AvailableCharactersChanged, {
            roomId,
            avatars: availableAvatars,
        });
    }

    private broadcastAvatarClaimCount(roomId: string): void {
        const availableAvatars = this.dependencies.avatarManager.getAvailableAvatars(roomId);

        const payload: AvatarClaimCountChangedDto = {
            roomId,
            avatars: availableAvatars,
        };

        this.logger.log(`Broadcasting avatar availability for room ${roomId}: ${availableAvatars.length} available`);
        this.server.to(roomId).emit(WaitingRoomEvent.AvatarClaimCountChanged, payload);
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

    private isAvatarAvailableForPlayer(roomId: string, playerId: string, avatar: Avatar): boolean {
        // If the avatar is generally available or claimed by this player, it's available
        return this.dependencies.avatarManager.isAvatarAvailable(roomId, avatar) || this.isAvatarClaimedByPlayer(roomId, playerId, avatar);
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

        this.logger.log(`Automatically releasing avatar ${currentAvatar} for player ${playerId} in room ${roomId}`);

        this.dependencies.avatarManager.releaseAvatar(roomId, currentAvatar);

        roomMap.delete(playerId);
    }

    private claimAvatarForPlayer(roomId: string, playerId: string, avatar: Avatar): boolean {
        this.ensureRoomMapExists(roomId);

        const claimed = this.dependencies.avatarManager.claimAvatar(roomId, avatar);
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
        this.logger.log(`Avatar ${avatar} claimed by player ${playerId} in room ${roomId}`);
    }

    private validateRoomAndAvatar(roomId: string, playerId: string, avatar: Avatar): { isValid: boolean; response?: ClaimAvatarResponseDto } {
        const lobby = this.dependencies.sessionRegistry.getSession(roomId);
        if (!lobby) {
            this.logger.warn(`Room ${roomId} not found during avatar claim`);
            return { isValid: false, response: { success: false, reason: RoomFailureReason.RoomNotFound } };
        }

        if (!this.isAvatarAvailableForPlayer(roomId, playerId, avatar)) {
            this.logger.warn(`Avatar ${avatar} already claimed by another player in room ${roomId}`);
            return { isValid: false, response: { success: false, reason: RoomFailureReason.AvatarAlreadyClaimed } };
        }

        return { isValid: true };
    }

    private processAvatarClaim(roomId: string, playerId: string, avatar: Avatar): { success: boolean } {
        this.releasePlayerAvatar(roomId, playerId);

        const claimed = this.claimAvatarForPlayer(roomId, playerId, avatar);
        return { success: claimed };
    }

    private broadcastUpdates(roomId: string): void {
        this.broadcastAvailableAvatars(roomId);
        this.broadcastAvatarClaimCount(roomId);
    }
}
