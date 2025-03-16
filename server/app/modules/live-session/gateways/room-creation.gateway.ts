import { Injectable, Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { countCompletedParticipants, countPendingParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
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
        const participant: CompleteLobbyParticipant = {
            id: clientId,
            name: data.hostName,
            avatar: data.hostAvatar,
            attributeModifier: data.attributeModifier,
            attributes: data.attributes,
        };

        const params: LobbyCreationParams = {
            gameTemplateId: data.gameTemplateId,
            participant,
        };

        const lobby = await this.waitingRoomService.createLobby(params);
        if (!lobby) {
            return {
                success: false,
                errorMessage: 'Failed to create lobby',
            };
        }

        lobby.isLocked = false;

        const sockets = this.server.sockets.sockets;
        const clientSocket = sockets.get(clientId);
        if (clientSocket) {
            clientSocket.join(lobby.channelId);

            this.gatewayServices.clientRoomMapping.registerClientRoomMapping(clientId, lobby.channelId);
        } else {
            this.logger.warn(`Could not find socket for client ${clientId} to join room ${lobby.channelId}`);
        }

        const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(lobby.players);
        this.server.to(lobby.channelId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId: lobby.channelId,
            participants: this.gatewayServices.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos),
        });

        this.logger.log(`Lobby ${lobby.channelId} created by ${clientId}`);
        return {
            success: true,
            response: { roomId: lobby.channelId },
        };
    }

    private verifyAccessCode(accessCode: string): VerifyCodeResult {
        const roomId = accessCode;
        const lobby = this.dependencies.sessionRegistry.getSession(roomId);

        if (!lobby) {
            this.logger.log(`Access code ${accessCode} is invalid - room not found`);
            return {
                isValid: false,
                response: {
                    isValid: false,
                    reason: RoomFailureReason.RoomNotFound,
                },
            };
        }

        const completedPlayerCount = countCompletedParticipants(lobby.players);
        const pendingPlayerCount = countPendingParticipants(lobby.players);
        const hasCapacity = completedPlayerCount < lobby.maxPlayers;
        const isLocked = !!lobby.isLocked;

        this.logger.log(
            `Access code ${accessCode} is valid, completed players: ${completedPlayerCount}/${lobby.maxPlayers}, ` +
                `pending: ${pendingPlayerCount}, locked: ${isLocked}`,
        );

        if (isLocked) {
            return {
                isValid: true,
                response: {
                    isValid: true,
                    roomId,
                    playerCount: completedPlayerCount,
                    pendingPlayerCount,
                    maxPlayers: lobby.maxPlayers,
                    hasCapacity: false,
                    isLocked: true,
                    reason: RoomFailureReason.RoomLocked,
                },
            };
        }

        return {
            isValid: true,
            response: {
                isValid: true,
                roomId,
                playerCount: completedPlayerCount,
                pendingPlayerCount,
                maxPlayers: lobby.maxPlayers,
                hasCapacity,
                isLocked: false,
                reason: !hasCapacity ? RoomFailureReason.RoomFull : undefined,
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
