import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';

import { BasicLobbyParticipant, CompleteLobbyParticipant, isCompleteParticipant } from '@app/modules/live-session/models/participants';

import { GameLobby } from '@app/modules/live-session/models/lobby';
import { AvailableCharacterEventDto, CompleteLobbyParticipantDto } from '@common/dto/session/events/waiting-room-event.dto';
import { WaitingRoomPlayerDto } from '@common/dto/session/waiting-room-player.dto';
import { WaitingRoomEvent } from '@common/dto/session/waiting-room.event-type';
import { AvatarManagerService } from './avatar-manager.service';
import { SessionRegistryService } from './session-registry.service';

/**
 * A utility service for WebSocket gateways that provides shared functionality between multiple gateways.
 *
 * This service represents an implementation of the DRY (Don't Repeat Yourself) principle by extracting
 * common functionality used by multiple gateways into a centralized service. Without this service, the
 * same code for mapping players to DTOs and broadcasting lobby updates would be duplicated across multiple
 * gateway classes, leading to maintenance challenges and potential inconsistencies.
 *
 * Benefits of this approach:
 * 1. Eliminates code duplication across gateways
 * 2. Provides a single point of update for common functionality
 * 3. Simplifies testing by isolating gateway-specific operations
 * 4. Improves cohesion by segregating data transformation logic from message handling
 *
 * While generally emitting WebSocket events directly from a service is not considered a best practice in NestJS
 * (as it typically belongs in gateway classes), this architecture makes a deliberate exception for several reasons:
 * 1. It centralizes all event emission logic related to lobby state in one place
 * 2. It prevents complex coordination between multiple gateways that would need to observe the same state changes
 * 3. It simplifies the gateway implementations, allowing them to focus on handling incoming messages
 * 4. It ensures consistent event payloads and emission logic across different event sources
 *
 * This architectural decision represents a pragmatic trade-off that prioritizes code maintainability
 * and consistency over strict adherence to layer separation in this specific module context.
 *
 * This service is used by various gateways such as WaitingRoomGateway and CharacterSetupGateway
 * to share common operations related to player data transformation and lobby state broadcasting.
 */
@Injectable()
export class SessionGatewayUtilsService {
    constructor(
        private readonly sessionRegistry: SessionRegistryService,
        private readonly avatarManager: AvatarManagerService,
    ) {}

    /**
     * Maps lobby participants to DTO objects suitable for client consumption
     *
     * @param players - Array of lobby participants (basic or complete)
     * @returns Array of player DTOs with type-specific properties
     */
    mapPlayersToDto(players: (BasicLobbyParticipant | CompleteLobbyParticipant)[]): WaitingRoomPlayerDto[] {
        return players.map((player) => {
            const dto: WaitingRoomPlayerDto = { id: player.id };
            if (isCompleteParticipant(player)) {
                dto.name = player.name;
                dto.avatar = player.avatar;
                dto.attributeModifier = player.attributeModifier;
                dto.attributes = player.attributes;
            }
            return dto;
        });
    }

    /**
     * Maps player DTOs to participant format for broadcasting events
     *
     * @param playerDtos - Array of player DTOs to convert
     * @returns Array of participants in the format needed for broadcasting
     */
    mapPlayerDtosToParticipants(playerDtos: WaitingRoomPlayerDto[]): CompleteLobbyParticipantDto[] {
        return playerDtos
            .filter((player) => player.name !== undefined)
            .map(
                (player) =>
                    ({
                        playerId: player.id,
                        name: player.name ?? '',
                        avatar: player.avatar,
                        attributeModifier: player.attributeModifier,
                        attributes: player.attributes || {},
                    }) as CompleteLobbyParticipantDto,
            );
    }

    /**
     * Broadcasts lobby state updates to all connected clients in a specific room
     *
     * @param server - Socket.IO server instance for broadcasting
     * @param lobbyId - ID of the lobby to broadcast updates to
     */
    broadcastLobbyUpdate(server: Server, lobbyId: string): void {
        const lobby = this.sessionRegistry.getSession(lobbyId);
        if (!lobby) return;

        const playerDtos = this.mapPlayersToDto(lobby.players);
        const participants = this.mapPlayerDtosToParticipants(playerDtos);

        server.to(lobbyId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId: lobbyId,
            participants,
        });
    }

    /**
     * Broadcasts available character updates when player composition changes
     *
     * @param server - Socket.IO server instance for broadcasting
     * @param roomId - ID of the room to broadcast updates to
     */
    broadcastAvailableCharacters(server: Server, roomId: string): void {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) return;

        const availableAvatars = this.avatarManager.getAvailableAvatars(roomId);
        const eventData: AvailableCharacterEventDto = {
            roomId,
            avatars: availableAvatars,
        };

        // Send to all players in the room
        server.to(roomId).emit(WaitingRoomEvent.AvailableCharactersChanged, eventData);
    }

    /**
     * Cleans up disconnected "ghost" players from a lobby
     *
     * @param lobby - The lobby to clean up
     * @param server - The Socket.IO server instance for checking connections
     * @param context - A string context for logging
     * @returns true if any players were removed, false otherwise
     */
    cleanupGhostPlayers(lobby: GameLobby, server: Server, context: string): boolean {
        const activePlayers = lobby.players.filter((player) => {
            // If the player is the host, always consider them active
            if (player.id === lobby.hostId) return true;

            // Check if player socket still exists in the server
            const socket = server.sockets.sockets.get(player.id);
            return socket !== undefined;
        });

        if (activePlayers.length < lobby.players.length) {
            const logger = new Logger('SessionGatewayUtils');
            logger.log(
                `[${context}] Found ${lobby.players.length - activePlayers.length} ghost players in room ${lobby.channelId}. ` +
                    'Cleaning up player list.',
            );

            // Replace the players list with active players
            lobby.players = activePlayers;

            const updatedPlayerIds = lobby.players.map((p) => p.id).join(', ');
            logger.log(
                `[${context}] Room ${lobby.channelId} updated state - players: ${lobby.players.length}/${lobby.maxPlayers}, ` +
                    `player IDs: [${updatedPlayerIds}]`,
            );

            return true;
        }

        return false;
    }
}
