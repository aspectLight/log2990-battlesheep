import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { GameSocketEvent } from '@common/dtos/game-event.dto';

import { GameService } from '@app/modules/game/services/game.service';
import { countCompletedParticipants, isCompleteParticipant } from '@app/modules/live-session/guards/participant-completion.guard';
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition.service';
import {
    GameStartedNotificationDto,
    StartGameFailureReason,
    StartLiveSessionRequestDto,
    StartLiveSessionResponseDto,
    WaitingRoomEvent,
} from '@common/dtos/room-event.dto';

/**
 * @interface LobbyValidationResult
 * @description Result of validating a lobby for game start
 */
interface LobbyValidationResult {
    readonly isValid: boolean;
    readonly response?: StartLiveSessionResponseDto;
    readonly lobby?: GameLobby;
}

/**
 * @interface PlayerCountValidationResult
 * @description Result of validating player count constraints
 */
interface PlayerCountValidationResult {
    readonly isValid: boolean;
    readonly response?: StartLiveSessionResponseDto;
}

/**
 * @interface SessionTransitionResult
 * @description Result of transitioning from waiting room to live session
 */
interface SessionTransitionResult {
    readonly success: boolean;
    readonly response?: StartLiveSessionResponseDto;
}

/**
 * @interface SessionStartParams
 * @description Parameters for starting a game session
 */
interface SessionStartParams {
    readonly roomId: string;
    readonly clientId: string;
}

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class SessionTransitionGateway implements OnGatewayInit, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(SessionTransitionGateway.name);

    constructor(
        @Inject(SessionRegistryService) private readonly sessionRegistry: SessionRegistryService,
        @Inject(SessionTransitionService) private readonly sessionTransition: SessionTransitionService,
        @Inject(GameService) private readonly gameService: GameService,
    ) {}

    onModuleInit(): void {
        try {
            this.logger.log('Session Transition Gateway initializing');
        } catch (error) {
            this.handleError('Error during Session Transition Gateway initialization', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.logger.log('Session Transition Gateway shutting down');
        } catch (error) {
            this.handleError('Error during Session Transition Gateway cleanup', error);
        }
    }

    @SubscribeMessage(WaitingRoomEvent.StartLiveSession)
    async handleStartGame(@ConnectedSocket() client: Socket, @MessageBody() data: StartLiveSessionRequestDto): Promise<StartLiveSessionResponseDto> {
        try {
            const sessionParams = this.createSessionParams(client.id, data.roomId);
            return await this.processGameStart(sessionParams);
        } catch (error) {
            return this.handleGameStartError(error);
        }
    }

    afterInit(): void {
        this.logger.log('Session Transition Gateway initialized');
    }

    private createSessionParams(clientId: string, roomId: string): SessionStartParams {
        this.logger.log(`Request from client ${clientId} for room ${roomId}`);
        return { roomId, clientId };
    }

    private async processGameStart(sessionParams: SessionStartParams): Promise<StartLiveSessionResponseDto> {
        const { roomId } = sessionParams;

        const validationResponse = await this.validateSessionConstraints(sessionParams);
        if (validationResponse) {
            return validationResponse;
        }

        return await this.initiateGameTransition(roomId);
    }

    private async validateSessionConstraints(params: SessionStartParams): Promise<StartLiveSessionResponseDto | null> {
        const { roomId } = params;

        const validationResult = await this.validateLobby(params);
        if (!validationResult.isValid) {
            return validationResult.response;
        }

        const lobby = validationResult.lobby;
        const playerCountResult = await this.validatePlayerCount(roomId, lobby);
        if (!playerCountResult.isValid) {
            return playerCountResult.response;
        }

        return null;
    }

    private async initiateGameTransition(roomId: string): Promise<StartLiveSessionResponseDto> {
        this.broadcastGameStartNotification(roomId);

        const transitionResult = await this.performSessionTransition(roomId);
        if (!transitionResult.success) {
            return transitionResult.response;
        }

        this.logger.log(`Successfully started game for session ${roomId}`);
        return { success: true };
    }

    private handleGameStartError(error: unknown): StartLiveSessionResponseDto {
        this.handleError('Error starting game', error);
        return {
            success: false,
            reason: StartGameFailureReason.ServerError,
        };
    }

    private async validateLobby(params: SessionStartParams): Promise<LobbyValidationResult> {
        const { roomId, clientId } = params;

        const lobbyValidation = this.validateLobbyExists(roomId);
        if (!lobbyValidation.isValid) {
            return lobbyValidation;
        }

        const lobby = lobbyValidation.lobby;

        const hostValidation = this.validateClientIsHost(clientId, lobby);
        if (!hostValidation.isValid) {
            return hostValidation;
        }

        const setupValidation = this.validateCharacterSetupComplete(roomId, lobby);
        if (!setupValidation.isValid) {
            return setupValidation;
        }

        return { isValid: true, lobby };
    }

    private validateLobbyExists(roomId: string): LobbyValidationResult {
        const lobby = this.sessionRegistry.getSession(roomId);

        if (!lobby) {
            this.logger.error(`Cannot start game: Lobby ${roomId} not found`);
            return {
                isValid: false,
                response: { success: false, reason: StartGameFailureReason.RoomNotFound },
            };
        }

        return { isValid: true, lobby };
    }

    private validateClientIsHost(clientId: string, lobby: GameLobby): LobbyValidationResult {
        this.logger.log(`Lobby found: ${lobby.channelId}, host: ${lobby.hostId}, client: ${clientId}`);

        if (lobby.hostId !== clientId) {
            this.logger.error(`Cannot start game: ${clientId} is not the host (${lobby.hostId}) of lobby ${lobby.channelId}`);
            return {
                isValid: false,
                response: { success: false, reason: StartGameFailureReason.NotAdmin },
            };
        }

        return { isValid: true, lobby };
    }

    private validateCharacterSetupComplete(roomId: string, lobby: GameLobby): LobbyValidationResult {
        const incompleteSetup = lobby.players.some((player) => !isCompleteParticipant(player));

        if (incompleteSetup) {
            this.logger.error(`Cannot start game: Not all players have completed character setup in lobby ${roomId}`);
            return {
                isValid: false,
                response: { success: false, reason: StartGameFailureReason.IncompleteSetup },
            };
        }

        return { isValid: true, lobby };
    }

    private async validatePlayerCount(roomId: string, lobby: GameLobby): Promise<PlayerCountValidationResult> {
        const gameTemplateId = lobby.gameTemplateId;
        const maxPlayers = await this.gameService.getGameMaxPlayer(gameTemplateId);
        const minPlayers = 2;
        const completedPlayers = countCompletedParticipants(lobby.players);

        this.logger.log(`Game ${gameTemplateId} has a maximum of ${maxPlayers} players. Current completed players: ${completedPlayers}`);

        if (completedPlayers < minPlayers) {
            this.logger.error(`Cannot start game: Lobby ${roomId} has only ${completedPlayers} completed players, need at least ${minPlayers}`);
            return {
                isValid: false,
                response: { success: false, reason: StartGameFailureReason.NotEnoughPlayers },
            };
        }

        if (completedPlayers > maxPlayers) {
            this.logger.error(`Cannot start game: Lobby ${roomId} has ${completedPlayers} completed players, maximum is ${maxPlayers}`);
            return {
                isValid: false,
                response: { success: false, reason: StartGameFailureReason.TooManyPlayers },
            };
        }

        return { isValid: true };
    }

    private broadcastGameStartNotification(roomId: string): void {
        this.logger.log(`[BROADCAST] About to emit ${WaitingRoomEvent.GameStartedNotification} to room ${roomId}`);
        const notification: GameStartedNotificationDto = { roomId };
        this.server.to(roomId).emit(WaitingRoomEvent.GameStartedNotification, notification);
        this.logger.log(`[BROADCAST] Emitted ${WaitingRoomEvent.GameStartedNotification} to room ${roomId}`);
    }

    private async performSessionTransition(roomId: string): Promise<SessionTransitionResult> {
        this.logger.log(`Beginning transition to live session for room ${roomId}`);
        const result = await this.sessionTransition.transitionToLiveSession(this.server, roomId);

        if (!result.success) {
            this.logger.error(`Failed to transition session ${roomId} to live session`);
            return {
                success: false,
                response: { success: false, reason: StartGameFailureReason.TransitionFailed },
            };
        }

        if (!result.initResponse) {
            this.logger.error(`No initResponse available to broadcast for room ${roomId}`);
            return {
                success: false,
                response: { success: false, reason: StartGameFailureReason.InitializationFailed },
            };
        }

        this.broadcastInitResponse(roomId, result.initResponse);
        return { success: true };
    }

    private broadcastInitResponse(roomId: string, initResponse: unknown): void {
        this.logger.log(`[BROADCAST] About to emit ${GameSocketEvent.InitializeResponse} to room ${roomId}`);

        const logResponse = JSON.parse(JSON.stringify(initResponse));
        if (logResponse.liveSession?.worldMap) {
            logResponse.liveSession.worldMap.terrain = [];
        }

        this.logger.log(`Broadcasting payload structure: ${JSON.stringify(Object.keys(logResponse))}`);
        if (logResponse.liveSession) {
            this.logger.log(`liveSession structure: ${JSON.stringify(Object.keys(logResponse.liveSession))}`);
        }

        this.server.to(roomId).emit(GameSocketEvent.InitializeResponse, initResponse);
        this.logger.log(`[BROADCAST] Emitted ${GameSocketEvent.InitializeResponse} to room ${roomId}`);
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
