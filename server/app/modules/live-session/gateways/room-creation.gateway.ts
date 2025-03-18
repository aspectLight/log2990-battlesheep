import { Injectable, Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { countCompletedParticipants, countPendingParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import {
    CreateRoomRequestDto,
    RoomCreatedResponseDto,
    RoomFailureReason,
    VerifyAccessCodeRequestDto,
    VerifyAccessCodeResponseDto,
    WaitingRoomEvent,
} from '@common/dto/room-event.dto';

/**
 * @interface CreateRoomResult
 * @description Result of creating a new room
 */
interface CreateRoomResult {
    readonly success: boolean;
    readonly response?: RoomCreatedResponseDto;
    readonly errorMessage?: string;
}

/**
 * @interface VerifyCodeResult
 * @description Result of verifying an access code
 */
interface VerifyCodeResult {
    readonly isValid: boolean;
    readonly response: VerifyAccessCodeResponseDto;
    readonly errorMessage?: string;
}

/**
 * @class RoomCreationGateway
 * @description Gateway responsible for room creation and access code verification
 */
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class RoomCreationGateway implements OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(RoomCreationGateway.name);

    constructor(
        private readonly dependencies: SessionDependencies,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly gatewayServices: GatewayServicesConfig,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.CreateRoom)
    async handleCreateSession(@ConnectedSocket() client: Socket, @MessageBody() data: CreateRoomRequestDto): Promise<RoomCreatedResponseDto> {
        try {
            this.logger.log(`Create session request from ${client.id}`);

            const createRoomResult = await this.createRoom(client.id, data);
            if (!createRoomResult.success) {
                throw new Error(createRoomResult.errorMessage);
            }

            return createRoomResult.response;
        } catch (error) {
            this.handleError('Error creating lobby', error);
            throw new Error(`Failed to create lobby: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    @SubscribeMessage(WaitingRoomEvent.VerifyAccessCode)
    handleVerifyAccessCode(@ConnectedSocket() client: Socket, @MessageBody() data: VerifyAccessCodeRequestDto): VerifyAccessCodeResponseDto {
        try {
            this.logger.log(`Verifying access code request from ${client.id} for code ${data.accessCode}`);

            const verifyResult = this.verifyAccessCode(data.accessCode);
            return verifyResult.response;
        } catch (error) {
            this.handleError('Error verifying access code', error);
            return {
                isValid: false,
                reason: RoomFailureReason.ServerError,
            };
        }
    }

    afterInit(): void {
        this.logger.log('Room Creation Gateway initialized');
    }

    private async createRoom(clientId: string, data: CreateRoomRequestDto): Promise<CreateRoomResult> {
        const participant = this.createLobbyParticipant(clientId, data);
        const params = this.createLobbyParams(data.gameTemplateId, participant);

        const lobby = await this.waitingRoomService.createLobby(params);
        if (!lobby) {
            return this.createFailureResult('Failed to create lobby');
        }

        lobby.isLocked = false;

        const joinSuccess = this.joinClientToRoom(clientId, lobby.channelId);
        if (!joinSuccess) {
            this.logger.warn(`Could not find socket for client ${clientId} to join room ${lobby.channelId}`);
        }

        this.broadcastPlayersChanged(lobby.channelId, lobby.players);

        this.logger.log(`Lobby ${lobby.channelId} created by ${clientId}`);
        return this.createSuccessResult(lobby.channelId);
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

    private joinClientToRoom(clientId: string, channelId: string): boolean {
        const sockets = this.server.sockets.sockets;
        const clientSocket = sockets.get(clientId);

        if (!clientSocket) {
            return false;
        }

        clientSocket.join(channelId);
        this.gatewayServices.clientRoomMapping.registerClientRoomMapping(clientId, channelId);
        return true;
    }

    private broadcastPlayersChanged(channelId: string, players: LobbyParticipant[]): void {
        const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(players);
        this.server.to(channelId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId: channelId,
            participants: this.gatewayServices.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos),
        });
    }

    private createSuccessResult(channelId: string): CreateRoomResult {
        return {
            success: true,
            response: { roomId: channelId },
        };
    }

    private createFailureResult(errorMessage: string): CreateRoomResult {
        return {
            success: false,
            errorMessage,
        };
    }

    private verifyAccessCode(accessCode: string): VerifyCodeResult {
        const roomId = accessCode;
        const lobby = this.dependencies.sessionRegistry.getSession(roomId) as GameLobby | null;

        if (!lobby) {
            return this.createInvalidCodeResult(RoomFailureReason.RoomNotFound);
        }

        const roomCapacityInfo = this.getRoomCapacityInfo(lobby);
        const isLocked = !!lobby.isLocked;

        this.logVerificationResult(accessCode, roomCapacityInfo, isLocked);

        if (isLocked) {
            return this.createLockedRoomResult(roomId, roomCapacityInfo);
        }

        return this.createValidCodeResult(roomId, roomCapacityInfo, isLocked);
    }

    private createInvalidCodeResult(reason: RoomFailureReason): VerifyCodeResult {
        this.logger.log(`Access code is invalid - ${reason}`);
        return {
            isValid: false,
            response: {
                isValid: false,
                reason,
            },
        };
    }

    private getRoomCapacityInfo(lobby: GameLobby): {
        completedPlayerCount: number;
        pendingPlayerCount: number;
        maxPlayers: number;
        hasCapacity: boolean;
    } {
        const completedPlayerCount = countCompletedParticipants(lobby.players);
        const pendingPlayerCount = countPendingParticipants(lobby.players);
        const hasCapacity = completedPlayerCount < lobby.maxPlayers;

        return {
            completedPlayerCount,
            pendingPlayerCount,
            maxPlayers: lobby.maxPlayers,
            hasCapacity,
        };
    }

    private logVerificationResult(
        accessCode: string,
        roomInfo: {
            completedPlayerCount: number;
            pendingPlayerCount: number;
            maxPlayers: number;
        },
        isLocked: boolean,
    ): void {
        this.logger.log(
            `Access code ${accessCode} is valid, completed players: ${roomInfo.completedPlayerCount}/${roomInfo.maxPlayers}, ` +
                `pending: ${roomInfo.pendingPlayerCount}, locked: ${isLocked}`,
        );
    }

    private createLockedRoomResult(
        roomId: string,
        roomInfo: {
            completedPlayerCount: number;
            pendingPlayerCount: number;
            maxPlayers: number;
        },
    ): VerifyCodeResult {
        return {
            isValid: true,
            response: {
                isValid: true,
                roomId,
                playerCount: roomInfo.completedPlayerCount,
                pendingPlayerCount: roomInfo.pendingPlayerCount,
                maxPlayers: roomInfo.maxPlayers,
                hasCapacity: false,
                isLocked: true,
                reason: RoomFailureReason.RoomLocked,
            },
        };
    }

    private createValidCodeResult(
        roomId: string,
        roomInfo: {
            completedPlayerCount: number;
            pendingPlayerCount: number;
            maxPlayers: number;
            hasCapacity: boolean;
        },
        isLocked: boolean,
    ): VerifyCodeResult {
        return {
            isValid: true,
            response: {
                isValid: true,
                roomId,
                playerCount: roomInfo.completedPlayerCount,
                pendingPlayerCount: roomInfo.pendingPlayerCount,
                maxPlayers: roomInfo.maxPlayers,
                hasCapacity: roomInfo.hasCapacity,
                isLocked,
                reason: !roomInfo.hasCapacity ? RoomFailureReason.RoomFull : undefined,
            },
        };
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
}
