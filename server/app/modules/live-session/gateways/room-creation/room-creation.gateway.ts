import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { countCompletedParticipants, countPendingParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import {
    CreateRoomRequestDto,
    RoomCreatedResponseDto,
    RoomFailureReason,
    VerifyAccessCodeRequestDto,
    VerifyAccessCodeResponseDto,
    WaitingRoomEvent,
} from '@common/dtos/room-event.dto';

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
 * @interface RoomCapacityInfo
 * @description Information about room capacity and player counts
 */
interface RoomCapacityInfo {
    readonly completedPlayerCount: number;
    readonly pendingPlayerCount: number;
    readonly maxPlayers: number;
    readonly hasCapacity: boolean;
}

/**
 * @class RoomCreationGateway
 * @description Gateway responsible for room creation and access code verification
 */
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class RoomCreationGateway implements OnGatewayInit, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;

    @Inject(SessionRegistryService)
    private readonly sessionRegistry: SessionRegistryService;

    @Inject(WaitingRoomService)
    private readonly waitingRoomService: WaitingRoomService;

    @Inject(GatewayServicesConfig)
    private readonly gatewayServices: GatewayServicesConfig;

    private readonly logger = new Logger(RoomCreationGateway.name);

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
            this.logAccessCodeVerification(client.id, data.accessCode);
            const verifyResult = this.verifyAccessCode(data.accessCode);
            return verifyResult.response;
        } catch (error) {
            this.handleError('Error verifying access code', error);
            return this.createErrorVerificationResponse();
        }
    }

    onModuleInit(): void {
        try {
            this.logger.log('Room Creation Gateway initializing');
        } catch (error) {
            this.handleError('Error during Room Creation Gateway initialization', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.logger.log('Room Creation Gateway shutting down');
        } catch (error) {
            this.handleError('Error during Room Creation Gateway cleanup', error);
        }
    }

    afterInit(): void {
        this.logger.log('Room Creation Gateway initialized');
    }

    private logAccessCodeVerification(clientId: string, accessCode: string): void {
        this.logger.log(`Verifying access code request from ${clientId} for code ${accessCode}`);
    }

    private createErrorVerificationResponse(): VerifyAccessCodeResponseDto {
        return {
            isValid: false,
            reason: RoomFailureReason.ServerError,
        };
    }

    private async createRoom(clientId: string, data: CreateRoomRequestDto): Promise<CreateRoomResult> {
        const lobby = await this.createLobbyWithParticipant(clientId, data);
        if (!lobby) {
            return this.createFailureResult('Failed to create lobby');
        }

        this.setupRoomForClient(clientId, lobby);
        this.logLobbyCreation(clientId, lobby.channelId);

        return this.createSuccessResult(lobby.channelId);
    }

    private logLobbyCreation(clientId: string, channelId: string): void {
        this.logger.log(`Lobby ${channelId} created by ${clientId}`);
    }

    private async createLobbyWithParticipant(clientId: string, data: CreateRoomRequestDto): Promise<GameLobby | null> {
        const participant = this.createLobbyParticipant(clientId, data);
        const params = this.createLobbyParams(data.gameTemplateId, participant);

        return this.waitingRoomService.createLobby(params);
    }

    private setupRoomForClient(clientId: string, lobby: GameLobby): boolean {
        this.setInitialRoomState(lobby);
        const joinSuccess = this.joinClientToRoom(clientId, lobby.channelId);

        if (!joinSuccess) {
            this.logJoinFailure(clientId, lobby.channelId);
        }

        this.broadcastPlayersChanged(lobby.channelId, lobby.players);
        return joinSuccess;
    }

    private setInitialRoomState(lobby: GameLobby): void {
        lobby.isLocked = false;
    }

    private logJoinFailure(clientId: string, channelId: string): void {
        this.logger.warn(`Could not find socket for client ${clientId} to join room ${channelId}`);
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
        const clientSocket = this.findClientSocket(clientId);
        if (!clientSocket) {
            return false;
        }

        this.addClientToRoom(clientSocket, channelId, clientId);
        return true;
    }

    private findClientSocket(clientId: string): Socket | undefined {
        const sockets = this.server.sockets.sockets;
        return sockets.get(clientId);
    }

    private addClientToRoom(clientSocket: Socket, channelId: string, clientId: string): void {
        clientSocket.join(channelId);
        this.gatewayServices.clientRoomMapping.registerClientRoomMapping(clientId, channelId);
    }

    private broadcastPlayersChanged(channelId: string, players: LobbyParticipant[]): void {
        const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(players);
        const participantDtos = this.gatewayServices.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos);

        this.server.to(channelId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId: channelId,
            participants: participantDtos,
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
        const lobby = this.findLobbyByAccessCode(roomId);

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

    private findLobbyByAccessCode(accessCode: string): GameLobby | null {
        return this.sessionRegistry.getSession(accessCode) as GameLobby | null;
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

    private getRoomCapacityInfo(lobby: GameLobby): RoomCapacityInfo {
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

    private logVerificationResult(accessCode: string, roomInfo: RoomCapacityInfo, isLocked: boolean): void {
        this.logger.log(
            `Access code ${accessCode} is valid, completed players: ${roomInfo.completedPlayerCount}/${roomInfo.maxPlayers}, ` +
                `pending: ${roomInfo.pendingPlayerCount}, locked: ${isLocked}`,
        );
    }

    private createLockedRoomResult(roomId: string, roomInfo: RoomCapacityInfo): VerifyCodeResult {
        return {
            isValid: true,
            response: this.createLockedRoomResponse(roomId, roomInfo),
        };
    }

    private createLockedRoomResponse(roomId: string, roomInfo: RoomCapacityInfo): VerifyAccessCodeResponseDto {
        return {
            isValid: true,
            roomId,
            playerCount: roomInfo.completedPlayerCount,
            pendingPlayerCount: roomInfo.pendingPlayerCount,
            maxPlayers: roomInfo.maxPlayers,
            hasCapacity: false,
            isLocked: true,
            reason: RoomFailureReason.RoomLocked,
        };
    }

    private createValidCodeResult(roomId: string, roomInfo: RoomCapacityInfo, isLocked: boolean): VerifyCodeResult {
        return {
            isValid: true,
            response: this.createValidRoomResponse(roomId, roomInfo, isLocked),
        };
    }

    private createValidRoomResponse(roomId: string, roomInfo: RoomCapacityInfo, isLocked: boolean): VerifyAccessCodeResponseDto {
        return {
            isValid: true,
            roomId,
            playerCount: roomInfo.completedPlayerCount,
            pendingPlayerCount: roomInfo.pendingPlayerCount,
            maxPlayers: roomInfo.maxPlayers,
            hasCapacity: roomInfo.hasCapacity,
            isLocked,
            reason: !roomInfo.hasCapacity ? RoomFailureReason.RoomFull : undefined,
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
