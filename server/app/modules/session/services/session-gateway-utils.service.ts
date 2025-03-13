import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';

import { BasicLobbyParticipant, CompleteLobbyParticipant, isCompleteParticipant } from '@app/modules/session/models/participants';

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
     * Broadcasts lobby state updates to all connected clients in a specific room
     *
     * @param server - Socket.IO server instance for broadcasting
     * @param lobbyId - ID of the lobby to broadcast updates to
     */
    broadcastLobbyUpdate(server: Server, lobbyId: string): void {
        const lobby = this.sessionRegistry.getSession(lobbyId);
        if (!lobby) return;

        const playerDtos = this.mapPlayersToDto(lobby.players);
        const participants = playerDtos
            .filter((player) => player.name !== undefined)
            .map(
                (player) =>
                    ({
                        name: player.name ?? '',
                        avatar: player.avatar,
                        attributeModifier: player.attributeModifier,
                        attributes: player.attributes || {},
                    }) as CompleteLobbyParticipantDto,
            );

        server.to(lobbyId).emit(WaitingRoomEvent.PlayerLeftNotification, {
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
}
