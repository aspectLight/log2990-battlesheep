import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { GameService } from '@app/modules/game/services/game.service';
import { countCompletedParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { GameStartValidationResult } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition/session-transition.service';
import { SessionTransitionValidator } from '@app/modules/live-session/validators/session-transition/session-transition.validator';

import { GameSocketEvent } from '@common/dtos/game-event.dto';
import {
    GameStartedNotificationDto,
    StartGameFailureReason,
    StartLiveSessionRequestDto,
    StartLiveSessionResponseDto,
    WaitingRoomEvent,
} from '@common/dtos/room-event.dto';

@Injectable()
@WebSocketGateway({ cors: true })
export class SessionTransitionGateway {
    @WebSocketServer() private readonly server: Server;

    constructor(
        private readonly sessionRegistry: SessionRegistryService,
        private readonly sessionTransition: SessionTransitionService,
        private readonly gameService: GameService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.StartLiveSession)
    async handleStartGame(@ConnectedSocket() client: Socket, @MessageBody() data: StartLiveSessionRequestDto): Promise<StartLiveSessionResponseDto> {
        const clientId = client.id;
        const { roomId } = data;

        const lobby = this.getLobby(roomId);
        const lobbyValidation = SessionTransitionValidator.validateLobby(lobby, clientId);
        if (!lobbyValidation.isValid) {
            return { success: false, reason: lobbyValidation.reason };
        }

        const result = await this.validatePlayerCount(lobby);
        return !result.isValid ? { success: false, reason: result.reason } : this.startGameTransition(roomId);
    }

    private getLobby(roomId: string): GameLobby | null {
        return this.sessionRegistry.getSession(roomId) as GameLobby | null;
    }

    private async validatePlayerCount(lobby: GameLobby): Promise<GameStartValidationResult> {
        const minPlayers = 2;
        const maxPlayers = await this.gameService.getGameMaxPlayer(lobby.gameTemplateId);
        const completedPlayers = countCompletedParticipants(lobby.players);

        return SessionTransitionValidator.validatePlayerCount(completedPlayers, minPlayers, maxPlayers);
    }

    private async startGameTransition(roomId: string): Promise<StartLiveSessionResponseDto> {
        this.broadcastGameStarted(roomId);

        const transitionResult = await this.sessionTransition.transitionToLiveSession(this.server, roomId);

        if (!transitionResult.success) {
            return { success: false, reason: StartGameFailureReason.TransitionFailed };
        }

        if (!transitionResult.initResponse) {
            return { success: false, reason: StartGameFailureReason.InitializationFailed };
        }

        this.server.to(roomId).emit(GameSocketEvent.InitializeResponse, transitionResult.initResponse);

        return { success: true };
    }

    private broadcastGameStarted(roomId: string): void {
        const notification: GameStartedNotificationDto = { roomId };
        this.server.to(roomId).emit(WaitingRoomEvent.GameStartedNotification, notification);
    }
}
