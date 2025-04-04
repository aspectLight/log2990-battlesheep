import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { GameLobby } from '@app/modules/live-session/models/lobby';
import { BasicLobbyParticipant } from '@app/modules/live-session/models/participants';
import { ClientRoomMappingService } from '@app/modules/live-session/services/client-room-mapping/client-room-mapping.service';
import { PlayerDtoMapperService } from '@app/modules/live-session/services/player-dto-mapper/player-dto-mapper.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';
import { RoomJoinValidator } from '@app/modules/live-session/validators/room-join/room-join.validator';

import { JoinRoomRequestDto, RoomFailureReason, RoomJoinedResponseDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';

@Injectable()
@WebSocketGateway({ cors: true })
export class RoomJoinGateway {
    @WebSocketServer() private readonly server: Server;

    constructor(
        private readonly sessionRegistry: SessionRegistryService,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly clientRoomMapping: ClientRoomMappingService,
        private readonly playerDtoMapper: PlayerDtoMapperService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.JoinRoom)
    handleJoinSession(@ConnectedSocket() client: Socket, @MessageBody() data: JoinRoomRequestDto): RoomJoinedResponseDto {
        const { roomId } = data;

        if (this.isClientInRoom(client.id, roomId)) {
            return this.handleExistingPlayer(roomId);
        }

        return this.processNewJoin(client, roomId);
    }

    private isClientInRoom(clientId: string, roomId: string): boolean {
        return this.clientRoomMapping.getClientRoom(clientId) === roomId;
    }

    private handleExistingPlayer(roomId: string): RoomJoinedResponseDto {
        const lobby = this.getLobby(roomId);
        if (!lobby) {
            return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
        }

        return this.createJoinedResponse(lobby);
    }

    private processNewJoin(client: Socket, roomId: string): RoomJoinedResponseDto {
        const lobby = this.getLobby(roomId);
        const validationResult = RoomJoinValidator.validateRoomForJoining(lobby, client.id);

        if (!validationResult.isValid) {
            return { isJoined: false, reason: validationResult.reason };
        }

        const playerAdded = this.addPlayerToRoom(client.id, roomId);
        if (!playerAdded) {
            return { isJoined: false, reason: RoomFailureReason.ServerError };
        }

        this.setupClientInRoom(client, roomId);
        this.broadcastRoomUpdates(roomId);

        return this.createJoinedResponse(this.getLobby(roomId));
    }

    private getLobby(roomId: string): GameLobby | null {
        return this.sessionRegistry.getSession(roomId) as GameLobby | null;
    }

    private addPlayerToRoom(clientId: string, roomId: string): boolean {
        const participant: BasicLobbyParticipant = { id: clientId };
        return this.waitingRoomService.addPlayer(roomId, participant);
    }

    private setupClientInRoom(client: Socket, roomId: string): void {
        client.join(roomId);
        this.clientRoomMapping.registerClientRoomMapping(client.id, roomId);
    }

    private broadcastRoomUpdates(roomId: string): void {
        const lobby = this.getLobby(roomId);
        if (!lobby) return;

        this.broadcastPlayersChanged(roomId, lobby.players);
        this.broadcastAvailableCharacters(roomId);
    }

    private broadcastPlayersChanged(roomId: string, players: BasicLobbyParticipant[]): void {
        const playerDtos = this.playerDtoMapper.mapPlayersToDto(players);
        const participantDtos = this.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos);

        this.server.to(roomId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId,
            participants: participantDtos,
        });
    }

    private broadcastAvailableCharacters(roomId: string): void {
        const availableAvatars = this.waitingRoomService.getAvailableAvatars(roomId);
        this.server.to(roomId).emit(WaitingRoomEvent.AvailableCharactersChanged, {
            roomId,
            avatars: availableAvatars,
        });
    }

    private createJoinedResponse(lobby: GameLobby): RoomJoinedResponseDto {
        return {
            isJoined: true,
            hostId: lobby.hostId,
            players: this.playerDtoMapper.mapPlayersToDto(lobby.players),
        };
    }
}
