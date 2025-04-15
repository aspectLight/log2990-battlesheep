import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { countPendingParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby.model';
import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { ClientRoomMappingService } from '@app/modules/live-session/services/client-room-mapping/client-room-mapping.service';
import { PlayerDtoMapperService } from '@app/modules/live-session/services/player-dto-mapper/player-dto-mapper.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';
import { RoomCreationValidator } from '@app/modules/live-session/validators/room-creation/room-creation.validator';

import { RoomAccessCodeResponse } from '@app/modules/live-session/interfaces/room-management.interfaces';
import {
    CreateRoomRequestDto,
    RoomCreatedResponseDto,
    RoomFailureReason,
    VerifyAccessCodeRequestDto,
    VerifyAccessCodeResponseDto,
    WaitingRoomEvent,
} from '@common/dtos/room-event.dto';

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class RoomCreationGateway {
    @WebSocketServer() private readonly server: Server;

    constructor(
        private readonly sessionRegistry: SessionRegistryService,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly clientRoomMapping: ClientRoomMappingService,
        private readonly playerDtoMapper: PlayerDtoMapperService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.CreateRoom)
    async handleCreateSession(@ConnectedSocket() client: Socket, @MessageBody() data: CreateRoomRequestDto): Promise<RoomCreatedResponseDto> {
        const lobby = await this.createLobbyWithParticipant(client.id, data);
        if (!lobby) {
            return { roomId: '' };
        }

        this.setupRoomForClient(client, lobby);
        return { roomId: lobby.channelId };
    }

    @SubscribeMessage(WaitingRoomEvent.VerifyAccessCode)
    handleVerifyAccessCode(@ConnectedSocket() _client: Socket, @MessageBody() data: VerifyAccessCodeRequestDto): VerifyAccessCodeResponseDto {
        const lobby = this.sessionRegistry.getSession(data.accessCode) as GameLobby | null;
        const validationResult = RoomCreationValidator.validateAccessCode(lobby);

        if (!validationResult.isValid) {
            return this.createErrorResponse(validationResult.reason);
        }

        if (!lobby) {
            return this.createErrorResponse(RoomFailureReason.RoomNotFound);
        }

        if (!validationResult.roomState) {
            return this.createErrorResponse(validationResult.reason);
        }

        const roomInfo = this.buildRoomInfo(
            lobby.channelId,
            validationResult.roomState.completedPlayerCount,
            lobby.maxPlayers,
            validationResult.roomState.isLocked,
        );

        return this.createSuccessResponse(roomInfo);
    }

    private buildRoomInfo(roomId: string, playerCount: number, maxPlayers: number, isLocked: boolean): RoomAccessCodeResponse {
        const isFull = playerCount >= maxPlayers;
        const pendingPlayerCount = countPendingParticipants(this.sessionRegistry.getSession(roomId)?.players ?? []);

        return {
            roomId,
            playerCount,
            pendingPlayerCount,
            maxPlayers,
            isLocked,
            isFull,
        };
    }

    private createErrorResponse(reason: RoomFailureReason): VerifyAccessCodeResponseDto {
        return {
            isValid: false,
            reason: reason ?? RoomFailureReason.RoomNotFound,
        };
    }

    private createSuccessResponse(roomInfo: RoomAccessCodeResponse): VerifyAccessCodeResponseDto {
        const hasCapacity = !roomInfo.isFull;

        return {
            isValid: true,
            roomId: roomInfo.roomId,
            playerCount: roomInfo.playerCount,
            pendingPlayerCount: roomInfo.pendingPlayerCount,
            maxPlayers: roomInfo.maxPlayers,
            hasCapacity: roomInfo.isLocked ? false : hasCapacity,
            isLocked: roomInfo.isLocked,
            reason: this.getResponseReason(roomInfo.isLocked, roomInfo.isFull),
        };
    }

    private getResponseReason(isLocked: boolean, isFull: boolean): RoomFailureReason | undefined {
        if (isLocked) return RoomFailureReason.RoomLocked;
        if (isFull) return RoomFailureReason.RoomFull;
        return undefined;
    }

    private async createLobbyWithParticipant(clientId: string, data: CreateRoomRequestDto): Promise<GameLobby | null> {
        const participant = this.createLobbyParticipant(clientId, data);
        const params = this.createLobbyParams(data.gameTemplateId, participant);

        return this.waitingRoomService.createLobby(params);
    }

    private createLobbyParticipant(clientId: string, data: CreateRoomRequestDto): CompleteLobbyParticipant {
        return {
            id: clientId,
            name: data.hostName,
            avatar: data.hostAvatar,
            attributeModifier: data.attributeModifier,
            attributes: data.attributes,
        };
    }

    private createLobbyParams(gameTemplateId: string, participant: CompleteLobbyParticipant): LobbyCreationParams {
        return {
            gameTemplateId,
            participant,
        };
    }

    private setupRoomForClient(client: Socket, lobby: GameLobby): void {
        lobby.isLocked = false;
        client.join(lobby.channelId);

        this.clientRoomMapping.registerClientRoomMapping(client.id, lobby.channelId);
        this.broadcastPlayersChanged(lobby.channelId, lobby.players);
    }

    private broadcastPlayersChanged(channelId: string, players: LobbyParticipant[]): void {
        const playerDtos = this.playerDtoMapper.mapPlayersToDto(players);
        const participantDtos = this.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos);

        this.server.to(channelId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId: channelId,
            participants: participantDtos,
        });
    }
}
