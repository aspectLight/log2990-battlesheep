import { Injectable, Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { CharacterCreationParams } from '@app/modules/session/models/character';

import { GameStartedNotificationDto } from '@common/dto/session/events/game-started-notification.dto';

import { StartLiveSessionRequestDto } from '@common/dto/session/requests/start-live-session.request';
import { StartLiveSessionResponse } from '@common/dto/session/responses/start-live-session.response';

import { SessionDependencies } from '@app/modules/session/services/session-dependencies.service';
import { SessionGatewayUtilsService } from '@app/modules/session/services/session-gateway-utils.service';
import { SessionTransitionService } from '@app/modules/session/services/session-transition.service';
import { WaitingRoomService } from '@app/modules/session/services/waiting-room.service';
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
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }
            if (!this.dependencies.avatarManager.isAvatarAvailable(roomId, playerAvatar)) {
                return { isJoined: false, reason: RoomFailureReason.PlayerAlreadyInRoom };
            }

            const params: CharacterCreationParams = {
                playerId: client.id,
                name: playerName,
                avatar: playerAvatar,
                attributeModifier,
                attributes,
            };

            const completed = this.waitingRoomService.completeCharacterCreation(params);
            if (!completed) {
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }

            this.gatewayUtils.broadcastAvailableCharacters(this.server, roomId);

            const currentLobby = this.dependencies.sessionRegistry.getSession(roomId);
            if (!currentLobby) {
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }

            const playerDtos = this.gatewayUtils.mapPlayersToDto(currentLobby.players);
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
            const lobby = this.dependencies.sessionRegistry.getSession(roomId);

            if (!lobby) {
                return { success: false, reason: StartGameFailureReason.NotAdmin };
            }
            if (lobby.hostId !== client.id) {
                return { success: false, reason: StartGameFailureReason.NotAdmin };
            }
            if (lobby.players.length < 2) {
                return { success: false, reason: StartGameFailureReason.NotEnoughPlayers };
            }

            const notification: GameStartedNotificationDto = { roomId };
            this.server.to(roomId).emit(WaitingRoomEvent.GameStartedNotification, notification);

            const transitioned = await this.sessionTransition.transitionToLiveSession(this.server, roomId);
            if (!transitioned) {
                this.logger.error(`Failed to transition session ${roomId} to live session`);
                return { success: false, reason: StartGameFailureReason.NotEnoughPlayers };
            }

            this.logger.log(`Successfully started game for session ${roomId}`);
            return { success: true };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error starting game: ${errorMessage}`);
            return { success: false, reason: StartGameFailureReason.NotEnoughPlayers };
        }
    }

    afterInit(): void {
        this.logger.log('Character Setup Gateway initialized');
    }
}
