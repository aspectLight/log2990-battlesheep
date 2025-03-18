import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { countCompletedParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { BasicLobbyParticipant } from '@app/modules/live-session/models/participants';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { JoinRoomRequestDto, RoomFailureReason, RoomJoinedResponseDto, WaitingRoomEvent, WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';

/**
 * @interface GameLobby
 * @description Structure of a game lobby
 */
interface GameLobby {
    readonly channelId: string;
    readonly gameTemplateId: string;
    readonly hostId: string;
    readonly players: BasicLobbyParticipant[];
    readonly maxPlayers: number;
    readonly isInLiveMode?: boolean;
    readonly isLocked: boolean;
}

/**
 * @interface JoinRoomResult
 * @description Result of joining a room
 */
interface JoinRoomResult {
    readonly success: boolean;
    readonly response: RoomJoinedResponseDto;
    readonly errorMessage?: string;
}

/**
 * @interface RoomVerificationResult
 * @description Result of verifying a room exists and is joinable
 */
interface RoomVerificationResult {
    readonly success: boolean;
    readonly failureReason?: RoomFailureReason;
    readonly lobby?: GameLobby;
    readonly playerIds?: string;
}

/**
 * @interface PlayerAdditionResult
 * @description Result of adding a player to a room
 */
interface PlayerAdditionResult {
    readonly success: boolean;
    readonly failureReason?: RoomFailureReason;
    readonly lobby?: GameLobby;
    readonly players?: WaitingRoomPlayerDto[];
    readonly hostId?: string;
}

/**
 * @interface ExistingPlayerResult
 * @description Result of checking if a player already exists in a room
 */
interface ExistingPlayerResult {
    readonly success: boolean;
    readonly response?: RoomJoinedResponseDto;
}

/**
 * @interface RoomFullCheckResult
 * @description Result of checking if a room is full
 */
interface RoomFullCheckResult {
    readonly isFull: boolean;
    readonly completedPlayersCount?: number;
}

/**
 * @class RoomJoinGateway
 * @description Gateway responsible for handling room join operations
 */
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class RoomJoinGateway implements OnGatewayInit, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(RoomJoinGateway.name);

    constructor(
        @Inject(SessionRegistryService) private readonly sessionRegistry: SessionRegistryService,
        @Inject(WaitingRoomService) private readonly waitingRoomService: WaitingRoomService,
        @Inject(GatewayServicesConfig) private readonly gatewayServices: GatewayServicesConfig,
    ) {}

    onModuleInit(): void {
        try {
            this.logger.log('Room Join Gateway initializing');
        } catch (error) {
            this.handleError('Error during Room Join Gateway initialization', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.logger.log('Room Join Gateway shutting down');
        } catch (error) {
            this.handleError('Error during Room Join Gateway cleanup', error);
        }
    }

    @SubscribeMessage(WaitingRoomEvent.JoinRoom)
    handleJoinSession(@ConnectedSocket() client: Socket, @MessageBody() data: JoinRoomRequestDto): RoomJoinedResponseDto {
        try {
            const { roomId } = data;
            this.logger.log(`Join session request from ${client.id} for session ${roomId}`);

            if (this.isClientAlreadyInRoom(client.id, roomId)) {
                return this.handleExistingRoomJoin(client.id, roomId);
            }

            return this.processNewRoomJoin(client, roomId);
        } catch (error) {
            this.handleError('Error joining session', error);
            return this.createErrorResponse(RoomFailureReason.ServerError);
        }
    }

    afterInit(): void {
        this.logger.log('Room Join Gateway initialized');
    }

    private createErrorResponse(reason: RoomFailureReason): RoomJoinedResponseDto {
        return { isJoined: false, reason };
    }

    private isClientAlreadyInRoom(clientId: string, roomId: string): boolean {
        const existingRoom = this.gatewayServices.clientRoomMapping.getClientRoom(clientId);
        const isAlreadyInRoom = existingRoom === roomId;

        if (isAlreadyInRoom) {
            this.logger.log(`Client ${clientId} is already registered in room ${roomId}`);
        }

        return isAlreadyInRoom;
    }

    private handleExistingRoomJoin(clientId: string, roomId: string): RoomJoinedResponseDto {
        const lobby = this.findLobbyById(roomId);

        if (!lobby) {
            this.logger.warn(`Room ${roomId} not found for client ${clientId}`);
            return this.createErrorResponse(RoomFailureReason.RoomNotFound);
        }

        return this.createSuccessResponse(lobby);
    }

    private findLobbyById(roomId: string): GameLobby | null {
        return (this.sessionRegistry.getSession(roomId) as GameLobby) || null;
    }

    private createSuccessResponse(lobby: GameLobby): RoomJoinedResponseDto {
        const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(lobby.players);
        return {
            isJoined: true,
            hostId: lobby.hostId,
            players: playerDtos,
        };
    }

    private processNewRoomJoin(client: Socket, roomId: string): RoomJoinedResponseDto {
        const joinResult = this.processJoinRoom(client, roomId);

        if (joinResult.success) {
            this.logger.log(`Client ${client.id} successfully joined room ${roomId}`);
        } else {
            this.logger.warn(`Client ${client.id} failed to join room ${roomId}: ${joinResult.response.reason}`);
        }

        return joinResult.response;
    }

    private processJoinRoom(client: Socket, roomId: string): JoinRoomResult {
        const verificationResult = this.verifyRoomExistsAndIsJoinable(roomId, client.id);
        if (!verificationResult.success) {
            return this.createFailedJoinResult(verificationResult.failureReason);
        }

        const lobby = verificationResult.lobby as GameLobby;

        const existingPlayerResult = this.checkExistingPlayer(client, roomId);
        if (existingPlayerResult.success) {
            return this.createSuccessJoinResult(existingPlayerResult.response as RoomJoinedResponseDto);
        }

        const roomFullCheck = this.checkIfRoomIsFull(lobby);
        if (roomFullCheck.isFull) {
            return this.createFailedJoinResult(RoomFailureReason.RoomFull);
        }

        return this.performPlayerAddition(client, roomId);
    }

    private createFailedJoinResult(reason?: RoomFailureReason): JoinRoomResult {
        return {
            success: false,
            response: { isJoined: false, reason },
        };
    }

    private createSuccessJoinResult(response: RoomJoinedResponseDto): JoinRoomResult {
        return {
            success: true,
            response,
        };
    }

    private performPlayerAddition(client: Socket, roomId: string): JoinRoomResult {
        const additionResult = this.addPlayerToRoom(client.id, roomId);
        if (!additionResult.success) {
            return this.createFailedJoinResult(additionResult.failureReason);
        }

        this.addClientToRoom(client, roomId);
        this.broadcastRoomUpdates(roomId);

        return this.createSuccessJoinResult({
            isJoined: true,
            hostId: additionResult.hostId,
            players: additionResult.players,
        });
    }

    private verifyRoomExistsAndIsJoinable(roomId: string, clientId?: string): RoomVerificationResult {
        const lobby = this.findLobbyById(roomId);

        if (!lobby) {
            this.logger.log(`Room ${roomId} not found during join request`);
            return {
                success: false,
                failureReason: RoomFailureReason.RoomNotFound,
            };
        }

        if (this.isRoomLocked(lobby, clientId)) {
            this.logger.log(`Room ${roomId} is locked, rejecting join request for client ${clientId}`);
            return {
                success: false,
                failureReason: RoomFailureReason.RoomLocked,
            };
        }

        const playerIds = this.getPlayerIdsString(lobby);
        this.logger.log(`Room ${roomId} current state - players: ${lobby.players.length}/${lobby.maxPlayers}, player IDs: [${playerIds}]`);

        return {
            success: true,
            lobby,
            playerIds,
        };
    }

    private isRoomLocked(lobby: GameLobby, clientId?: string): boolean {
        return lobby.isLocked && !!clientId && clientId !== lobby.hostId;
    }

    private getPlayerIdsString(lobby: GameLobby): string {
        return lobby.players.map((p) => p.id).join(', ');
    }

    private checkExistingPlayer(client: Socket, roomId: string): ExistingPlayerResult {
        const lobby = this.findLobbyById(roomId);
        if (!lobby) {
            return { success: false };
        }

        const existingPlayer = this.findPlayerInLobby(lobby, client.id);
        if (!existingPlayer) {
            return { success: false };
        }

        this.logger.log(`Player ${client.id} is already in room ${roomId}`);

        const existingLobby = this.findLobbyById(roomId);
        if (!existingLobby) {
            return { success: false };
        }

        const response = this.prepareExistingPlayerResponse(existingLobby);
        this.addClientToRoom(client, roomId);

        return {
            success: true,
            response,
        };
    }

    private findPlayerInLobby(lobby: GameLobby, clientId: string): BasicLobbyParticipant | undefined {
        return lobby.players.find((p) => p.id === clientId);
    }

    private prepareExistingPlayerResponse(lobby: GameLobby): RoomJoinedResponseDto {
        const existingPlayerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(lobby.players);
        return {
            isJoined: true,
            hostId: lobby.hostId,
            players: existingPlayerDtos,
        };
    }

    private checkIfRoomIsFull(lobby: GameLobby): RoomFullCheckResult {
        this.gatewayServices.playerCleanup.cleanupGhostPlayers(lobby, this.server, 'joinSession');

        const completedPlayersCount = countCompletedParticipants(lobby.players);
        if (completedPlayersCount >= lobby.maxPlayers) {
            this.logger.log(`Room ${lobby.channelId} is full. Completed players: ${completedPlayersCount}, Max players: ${lobby.maxPlayers}`);
            return { isFull: true, completedPlayersCount };
        }

        return { isFull: false, completedPlayersCount };
    }

    private addPlayerToRoom(clientId: string, roomId: string): PlayerAdditionResult {
        const participant = this.createParticipant(clientId);
        this.logger.log(`Attempting to add player ${clientId} to room ${roomId}`);

        if (!this.tryAddPlayerToWaitingRoom(roomId, participant)) {
            this.logger.log(`Failed to add player ${clientId} to room ${roomId}`);
            return this.createFailedAdditionResult(RoomFailureReason.RoomNotFound);
        }

        this.logger.log(`Successfully added player ${clientId} to room ${roomId}`);

        const currentLobby = this.findLobbyById(roomId);
        if (!currentLobby) {
            this.logger.log(`Failed to get current lobby after adding player ${clientId}`);
            return this.createFailedAdditionResult(RoomFailureReason.RoomNotFound);
        }

        this.logUpdatedRoomState(currentLobby);
        return this.createSuccessAdditionResult(currentLobby);
    }

    private createParticipant(clientId: string): BasicLobbyParticipant {
        return { id: clientId };
    }

    private tryAddPlayerToWaitingRoom(roomId: string, participant: BasicLobbyParticipant): boolean {
        return this.waitingRoomService.addPlayer(roomId, participant);
    }

    private createFailedAdditionResult(reason: RoomFailureReason): PlayerAdditionResult {
        return {
            success: false,
            failureReason: reason,
        };
    }

    private createSuccessAdditionResult(lobby: GameLobby): PlayerAdditionResult {
        const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(lobby.players);
        return {
            success: true,
            lobby,
            players: playerDtos,
            hostId: lobby.hostId,
        };
    }

    private logUpdatedRoomState(lobby: GameLobby): void {
        const updatedPlayerIds = lobby.players.map((p) => p.id).join(', ');
        this.logger.log(
            `Room ${lobby.channelId} updated state - players: ${lobby.players.length}/${lobby.maxPlayers}, ` + `player IDs: [${updatedPlayerIds}]`,
        );
    }

    private broadcastRoomUpdates(roomId: string): void {
        const currentLobby = this.findLobbyById(roomId);
        if (!currentLobby) return;

        const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(currentLobby.players);

        this.broadcastPlayersChanged(roomId, playerDtos);
        this.broadcastAvailableCharacters(roomId);

        this.logger.log(`Player updates broadcast to room ${roomId}`);
    }

    private broadcastAvailableCharacters(roomId: string): void {
        this.gatewayServices.lobbyBroadcast.broadcastAvailableCharacters(this.server, roomId);
    }

    private broadcastPlayersChanged(roomId: string, playerDtos: WaitingRoomPlayerDto[]): void {
        this.server.to(roomId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId,
            participants: this.gatewayServices.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos),
        });
    }

    private addClientToRoom(client: Socket, roomId: string): void {
        client.join(roomId);
        this.gatewayServices.clientRoomMapping.registerClientRoomMapping(client.id, roomId);
        this.logger.log(`Client ${client.id} joined room ${roomId}`);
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
