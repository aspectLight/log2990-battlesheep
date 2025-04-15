import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { countCompletedParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { AvatarManagerService } from '@app/modules/live-session/services/avatar-manager/avatar-manager.service';
import { PlayerDtoMapperService } from '@app/modules/live-session/services/player-dto-mapper/player-dto-mapper.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';
import { safeAsync } from '@app/modules/live-session/utils/async-utils';

import { CharacterCreationParams } from '@app/modules/live-session/interfaces/player.interfaces';
import { RoomValidator } from '@app/modules/live-session/validators/room/room.validator';
import {
    AvailableCharacterEventDto,
    CompleteCharacterCreationRequestDto,
    RoomFailureReason,
    RoomJoinedResponseDto,
    WaitingRoomEvent,
    WaitingRoomPlayerDto,
} from '@common/dtos/room-event.dto';

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class CharacterCreationGateway {
    @WebSocketServer() private readonly server: Server;

    constructor(
        private readonly sessionRegistry: SessionRegistryService,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly playerDtoMapper: PlayerDtoMapperService,
        private readonly avatarManager: AvatarManagerService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.CompleteCharacterCreation)
    async handleCompleteCharacterCreation(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: CompleteCharacterCreationRequestDto,
    ): Promise<RoomJoinedResponseDto> {
        const playerId = client.id;

        const result = await safeAsync(async () => this.processCharacterCreation(playerId, data));

        return result.error ? { isJoined: false, reason: RoomFailureReason.ServerError } : result.data;
    }

    broadcastLobbyUpdate(roomId: string): void {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) {
            return;
        }

        const playerDtos = this.playerDtoMapper.mapPlayersToDto(lobby.players);
        this.broadcastPlayersChanged(roomId, playerDtos);
    }

    private async processCharacterCreation(playerId: string, data: CompleteCharacterCreationRequestDto): Promise<RoomJoinedResponseDto> {
        const lobby = this.sessionRegistry.getSession(data.roomId);
        const completedCount = lobby ? countCompletedParticipants(lobby.players) : 0;
        const isRoomFull = lobby ? completedCount >= lobby.maxPlayers : false;

        const validationResult = RoomValidator.validate(lobby, playerId, isRoomFull, lobby?.isLocked || false);
        if (!validationResult.isValid) {
            // Using || instead of ?? here as we're performing boolean operations to check if any condition is true, not handling null/undefined cases
            // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
            return { isJoined: false, reason: validationResult.reason || RoomFailureReason.ServerError };
        }

        const characterParams = this.buildCharacterParams(playerId, data);
        if (!this.waitingRoomService.completeCharacterCreation(characterParams)) {
            return { isJoined: false, reason: RoomFailureReason.ServerError };
        }

        this.checkRoomAutoLock(data.roomId);
        return this.getBroadcastResponse(data.roomId);
    }

    private buildCharacterParams(playerId: string, data: CompleteCharacterCreationRequestDto): CharacterCreationParams {
        const { playerName, playerAvatar, attributeModifier, attributes } = data;
        return { playerId, name: playerName, avatar: playerAvatar, attributeModifier, attributes };
    }

    private checkRoomAutoLock(roomId: string): void {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby || lobby.isLocked) return;

        const completedPlayersCount = countCompletedParticipants(lobby.players);
        if (completedPlayersCount >= lobby.maxPlayers) {
            this.lockRoom(roomId);
            this.server.to(roomId).emit(WaitingRoomEvent.RoomFull, {
                roomId,
                maxPlayers: lobby.maxPlayers,
                currentPlayers: completedPlayersCount,
            });
        }
    }

    private lockRoom(roomId: string): void {
        if (this.waitingRoomService.lockLobby(roomId)) {
            this.server.to(roomId).emit(WaitingRoomEvent.RoomLockStatusChanged, {
                roomId,
                isLocked: true,
            });
        }
    }

    private getBroadcastResponse(roomId: string): RoomJoinedResponseDto {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) {
            return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
        }

        const playerDtos = this.playerDtoMapper.mapPlayersToDto(lobby.players);
        this.broadcastPlayersChanged(roomId, playerDtos);
        this.broadcastAvailableCharacters(roomId);

        return {
            isJoined: true,
            hostId: lobby.hostId,
            players: playerDtos,
        };
    }

    private broadcastPlayersChanged(roomId: string, playerDtos: WaitingRoomPlayerDto[]): void {
        this.server.to(roomId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId,
            participants: this.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos),
        });
    }

    private broadcastAvailableCharacters(roomId: string): void {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) {
            return;
        }

        const availableAvatars = this.avatarManager.getAvailableAvatars(roomId);
        const eventData: AvailableCharacterEventDto = {
            roomId,
            avatars: availableAvatars,
        };

        this.server.to(roomId).emit(WaitingRoomEvent.AvailableCharactersChanged, eventData);
    }
}
