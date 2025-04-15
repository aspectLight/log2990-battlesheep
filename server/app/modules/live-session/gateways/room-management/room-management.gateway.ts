import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { ClientRoomMappingService } from '@app/modules/live-session/services/client-room-mapping/client-room-mapping.service';
import { PlayerDtoMapperService } from '@app/modules/live-session/services/player-dto-mapper/player-dto-mapper.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';
import { RoomManagementValidator } from '@app/modules/live-session/validators/room-management/room-management.validator';

import { KickPlayerRequestDto, LeaveRoomRequestDto, PlayerKickedResponseDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';

@Injectable()
@WebSocketGateway({ cors: true })
export class RoomManagementGateway implements OnGatewayDisconnect {
    @WebSocketServer() private readonly server: Server;

    constructor(
        private readonly sessionRegistry: SessionRegistryService,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly clientRoomMapping: ClientRoomMappingService,
        private readonly playerDtoMapper: PlayerDtoMapperService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.LeaveRoom)
    handleLeaveSession(@ConnectedSocket() client: Socket, @MessageBody() data: LeaveRoomRequestDto): void {
        const { roomId, playerId } = data;

        this.clientRoomMapping.markIntentionalDisconnect(client.id);

        const lobby = this.getLobby(roomId);
        if (!lobby) return;

        if (playerId === lobby.hostId) {
            this.handleAdminLeaving(playerId, roomId);
            return;
        }

        if (this.waitingRoomService.removePlayer({ id: playerId })) {
            client.leave(roomId);
            this.clientRoomMapping.removeClientRoomMapping(playerId);
            this.broadcastUpdatedParticipants(roomId);
        }
    }

    @SubscribeMessage(WaitingRoomEvent.KickPlayer)
    handleKickPlayer(@ConnectedSocket() client: Socket, @MessageBody() data: KickPlayerRequestDto): PlayerKickedResponseDto {
        const { roomId, playerId } = data;
        const adminId = client.id;

        const lobby = this.getLobby(roomId);
        const validationResult = RoomManagementValidator.validateKickOperation(lobby, adminId);

        if (!validationResult.isValid) {
            return { success: false, playerId };
        }

        if (playerId === adminId) {
            this.handleAdminLeaving(adminId, roomId);
            return { success: true, playerId };
        }

        const success = this.kickPlayer(playerId, roomId);
        return { success, playerId };
    }

    handleDisconnect(client: Socket): void {
        const clientId = client.id;
        if (this.clientRoomMapping.isIntentionalDisconnect(clientId)) {
            return;
        }
        const roomId = this.clientRoomMapping.getClientRoom(clientId);
        if (!roomId) return;
        this.handleClientDisconnect(clientId, roomId);
    }

    private getLobby(roomId: string): GameLobby | null {
        return this.sessionRegistry.getSession(roomId) as GameLobby | null;
    }

    private handleClientDisconnect(clientId: string, roomId: string): void {
        const lobby = this.getLobby(roomId);
        if (!lobby) return;

        if (lobby?.isInLiveMode) {
            return;
        }

        if (clientId === lobby.hostId) {
            this.handleHostDisconnect(clientId, roomId, lobby);
        } else {
            this.handlePlayerDisconnect(clientId, roomId);
        }
    }

    private handleHostDisconnect(hostId: string, roomId: string, lobby: GameLobby): void {
        this.server.to(roomId).emit(WaitingRoomEvent.AdminLeftNotification, { roomId });

        const otherPlayers = lobby.players.filter((p) => p.id !== hostId);
        for (const player of otherPlayers) {
            this.disconnectPlayer(player.id, roomId);
        }

        this.waitingRoomService.removePlayer({ id: hostId });
    }

    private handlePlayerDisconnect(playerId: string, roomId: string): void {
        this.waitingRoomService.removePlayer({ id: playerId });
        this.clientRoomMapping.removeClientRoomMapping(playerId);
        this.broadcastUpdatedParticipants(roomId);
    }

    private disconnectPlayer(playerId: string, roomId: string): void {
        const socket = this.findSocketById(playerId);
        if (socket) {
            socket.leave(roomId);
        }
        this.clientRoomMapping.removeClientRoomMapping(playerId);
        this.waitingRoomService.removePlayer({ id: playerId });
    }

    private handleAdminLeaving(adminId: string, roomId: string): void {
        this.server.to(roomId).emit(WaitingRoomEvent.AdminLeftNotification, { roomId });

        const lobby = this.getLobby(roomId);
        if (!lobby) return;

        const playersToDisconnect = lobby.players.filter((p) => p.id !== adminId);
        for (const player of playersToDisconnect) {
            this.disconnectPlayer(player.id, roomId);
        }

        this.waitingRoomService.removePlayer({ id: adminId });
        const adminSocket = this.findSocketById(adminId);
        if (adminSocket) {
            adminSocket.leave(roomId);
        }
        this.clientRoomMapping.removeClientRoomMapping(adminId);
    }

    private kickPlayer(playerId: string, roomId: string): boolean {
        if (!this.waitingRoomService.removePlayer({ id: playerId })) {
            return false;
        }

        const playerSocket = this.findSocketById(playerId);
        if (playerSocket) {
            playerSocket.leave(roomId);
        }

        this.clientRoomMapping.removeClientRoomMapping(playerId);

        this.server.to(playerId).emit(WaitingRoomEvent.PlayerKickedNotification, {
            roomId,
            playerId,
        });

        this.broadcastUpdatedParticipants(roomId);
        return true;
    }

    private broadcastUpdatedParticipants(roomId: string): void {
        const lobby = this.getLobby(roomId);
        if (!lobby) return;

        const playerDtos = this.playerDtoMapper.mapPlayersToDto(lobby.players);
        const participantDtos = this.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos);

        this.server.to(roomId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId,
            participants: participantDtos,
        });

        this.broadcastAvailableCharacters(roomId);
    }

    private broadcastAvailableCharacters(roomId: string): void {
        const availableAvatars = this.waitingRoomService.getAvailableAvatars(roomId);
        this.server.to(roomId).emit(WaitingRoomEvent.AvailableCharactersChanged, {
            roomId,
            avatars: availableAvatars,
        });
    }

    private findSocketById(clientId: string): Socket | undefined {
        return this.server.sockets.sockets.get(clientId);
    }
}
