import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';

import { AvailableCharacterEventDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';

import { AvatarManagerService } from './avatar-manager.service';
import { PlayerDtoMapperService } from './player-dto-mapper.service';
import { SessionRegistryService } from './session-registry.service';

/**
 * Service responsible for broadcasting updates to lobby clients
 */
@Injectable()
export class LobbyBroadcastService {
    private readonly logger = new Logger(LobbyBroadcastService.name);

    constructor(
        private readonly sessionRegistry: SessionRegistryService,
        private readonly avatarManager: AvatarManagerService,
        private readonly playerDtoMapper: PlayerDtoMapperService,
    ) {}

    broadcastLobbyUpdate(server: Server, lobbyId: string): void {
        const lobby = this.sessionRegistry.getSession(lobbyId);
        if (!lobby) {
            this.logger.warn(`Cannot broadcast update - lobby ${lobbyId} not found`);
            return;
        }

        const playerDtos = this.playerDtoMapper.mapPlayersToDto(lobby.players);
        const participants = this.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos);

        server.to(lobbyId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId: lobbyId,
            participants,
        });

        this.logger.debug(`Broadcasted lobby update for room ${lobbyId} with ${participants.length} participants`);
    }

    broadcastAvailableCharacters(server: Server, roomId: string): void {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) {
            this.logger.warn(`Cannot broadcast available characters - lobby ${roomId} not found`);
            return;
        }

        const availableAvatars = this.avatarManager.getAvailableAvatars(roomId);
        const eventData: AvailableCharacterEventDto = {
            roomId,
            avatars: availableAvatars,
        };

        server.to(roomId).emit(WaitingRoomEvent.AvailableCharactersChanged, eventData);
        this.logger.debug(`Broadcasted available characters for room ${roomId}: ${availableAvatars.length} characters`);
    }
}
