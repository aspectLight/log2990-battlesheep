import { Injectable, Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { CharacterCreationParams } from '@app/modules/live-session/models/character';

import { GameStartedNotificationDto } from '@common/dto/session/events/game-started-notification.dto';

import { StartLiveSessionRequestDto } from '@common/dto/session/requests/start-live-session.request';
import { StartLiveSessionResponse } from '@common/dto/session/responses/start-live-session.response';

import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { SessionGatewayUtilsService } from '@app/modules/live-session/services/session-gateway-utils.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { GameSocketEvent } from '@common/dto/live-session/game.event-type';
import { CompleteCharacterCreationRequestDto } from '@common/dto/session/requests/complete-character-creation.request';
import { RoomJoinedResponse } from '@common/dto/session/responses/room-joined.response';
import { RoomFailureReason, StartGameFailureReason, WaitingRoomEvent } from '@common/dto/session/waiting-room.event-type';

/**
 * Gateway for handling character setup and game start events
 */
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class CharacterSetupGateway implements OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(CharacterSetupGateway.name);

    constructor(
        private readonly dependencies: SessionDependencies,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly gatewayUtils: SessionGatewayUtilsService,
        private readonly sessionTransition: SessionTransitionService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.CompleteCharacterCreation)
    handleCompleteCharacterCreation(@ConnectedSocket() client: Socket, @MessageBody() data: CompleteCharacterCreationRequestDto): RoomJoinedResponse {
        try {
            const { roomId, playerName, playerAvatar, attributeModifier, attributes } = data;
            this.logger.log(`Character creation request from ${client.id} for session ${roomId}`);
            const lobby = this.dependencies.sessionRegistry.getSession(roomId);

            if (!lobby) {
                this.logger.log(`Room ${roomId} not found during character creation`);
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }

            const playerIds = lobby.players.map((p) => p.id).join(', ');
            this.logger.log(
                `Room ${roomId} state before character creation - players: ${lobby.players.length}/${lobby.maxPlayers}, player IDs: [${playerIds}]`,
            );

            const playerInRoom = lobby.players.some((p) => p.id === client.id);
            if (!playerInRoom) {
                this.logger.log(`Player ${client.id} is not in room ${roomId} during character creation`);
                return { isJoined: false, reason: RoomFailureReason.PlayerAlreadyInRoom };
            }

            if (!this.dependencies.avatarManager.isAvatarAvailable(roomId, playerAvatar)) {
                this.logger.log(`Avatar ${playerAvatar} is not available in room ${roomId}`);
                return { isJoined: false, reason: RoomFailureReason.PlayerAlreadyInRoom };
            }

            const params: CharacterCreationParams = {
                playerId: client.id,
                name: playerName,
                avatar: playerAvatar,
                attributeModifier,
                attributes,
            };

            this.logger.log(`Completing character creation for player ${client.id} in room ${roomId}`);
            const completed = this.waitingRoomService.completeCharacterCreation(params);
            if (!completed) {
                this.logger.log(`Failed to complete character creation for player ${client.id}`);
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }
            this.logger.log(`Character creation completed successfully for player ${client.id}`);

            this.gatewayUtils.broadcastAvailableCharacters(this.server, roomId);

            const currentLobby = this.dependencies.sessionRegistry.getSession(roomId);
            if (!currentLobby) {
                this.logger.log(`Failed to get lobby ${roomId} after character creation`);
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }

            const updatedPlayerIds = currentLobby.players.map((p) => p.id).join(', ');
            this.logger.log(
                `Room ${roomId} state after character creation - players: ${currentLobby.players.length}/${currentLobby.maxPlayers}, ` +
                    `player IDs: [${updatedPlayerIds}]`,
            );

            const playerDtos = this.gatewayUtils.mapPlayersToDto(currentLobby.players);

            this.logger.log(`[BROADCAST] About to emit ${WaitingRoomEvent.PlayersChanged} to room ${roomId}`);
            this.server.to(roomId).emit(WaitingRoomEvent.PlayersChanged, {
                roomId,
                participants: this.gatewayUtils.mapPlayerDtosToParticipants(playerDtos),
            });
            this.logger.log(`[BROADCAST] Emitted ${WaitingRoomEvent.PlayersChanged} to room ${roomId}`);

            this.logger.log(`Character creation completed for player ${client.id} in session ${roomId}`);

            return {
                isJoined: true,
                hostId: currentLobby.hostId,
                players: playerDtos,
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error completing character creation: ${errorMessage}`);
            return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
        }
    }

    @SubscribeMessage(WaitingRoomEvent.StartLiveSession)
    async handleStartGame(@ConnectedSocket() client: Socket, @MessageBody() data: StartLiveSessionRequestDto): Promise<StartLiveSessionResponse> {
        try {
            const { roomId } = data;
            this.logger.log('===== START GAME REQUEST =====');
            this.logger.log(`Request from client ${client.id} for room ${roomId}`);

            const lobby = this.dependencies.sessionRegistry.getSession(roomId);

            if (!lobby) {
                this.logger.error(`Cannot start game: Lobby ${roomId} not found`);
                return { success: false, reason: StartGameFailureReason.NotAdmin };
            }

            this.logger.log(`Lobby found: ${roomId}, host: ${lobby.hostId}, client: ${client.id}`);

            if (lobby.hostId !== client.id) {
                this.logger.error(`Cannot start game: ${client.id} is not the host (${lobby.hostId}) of lobby ${roomId}`);
                return { success: false, reason: StartGameFailureReason.NotAdmin };
            }

            if (lobby.players.length < 2) {
                this.logger.error(`Cannot start game: Lobby ${roomId} has only ${lobby.players.length} players, need at least 2`);
                return { success: false, reason: StartGameFailureReason.NotEnoughPlayers };
            }

            this.logger.log(`[BROADCAST] About to emit ${WaitingRoomEvent.GameStartedNotification} to room ${roomId}`);
            const notification: GameStartedNotificationDto = { roomId };
            this.server.to(roomId).emit(WaitingRoomEvent.GameStartedNotification, notification);
            this.logger.log(`[BROADCAST] Emitted ${WaitingRoomEvent.GameStartedNotification} to room ${roomId}`);

            this.logger.log(`Beginning transition to live session for room ${roomId}`);
            const result = await this.sessionTransition.transitionToLiveSession(this.server, roomId);

            if (!result.success) {
                this.logger.error(`Failed to transition session ${roomId} to live session`);
                return { success: false, reason: StartGameFailureReason.NotEnoughPlayers };
            }

            if (result.initResponse) {
                this.logger.log(`[BROADCAST] About to emit ${GameSocketEvent.InitializeResponse} to room ${roomId}`);

                const logResponse = { ...result.initResponse };
                if (logResponse.liveSession) {
                    logResponse.liveSession = {
                        ...logResponse.liveSession,
                        worldMap: {
                            ...logResponse.liveSession.worldMap,
                            terrain: [],
                        },
                    };
                }
                this.logger.log(`Broadcasting payload structure: ${JSON.stringify(Object.keys(logResponse))}`);
                if (logResponse.liveSession) {
                    this.logger.log(`liveSession structure: ${JSON.stringify(Object.keys(logResponse.liveSession))}`);
                }

                this.server.to(roomId).emit(GameSocketEvent.InitializeResponse, result.initResponse);
                this.logger.log(`[BROADCAST] Emitted ${GameSocketEvent.InitializeResponse} to room ${roomId}`);
            } else {
                this.logger.error(`No initResponse available to broadcast for room ${roomId}`);
            }

            this.logger.log(`Successfully started game for session ${roomId}`);
            return { success: true };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error starting game: ${errorMessage}`);
            this.logger.error(error instanceof Error ? error.stack : 'No stack trace available');
            return { success: false, reason: StartGameFailureReason.NotEnoughPlayers };
        }
    }

    afterInit(): void {
        this.logger.log('Character Setup Gateway initialized');
    }
}
