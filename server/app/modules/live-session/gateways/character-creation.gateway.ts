import { Injectable, Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { CharacterCreationParams } from '@app/modules/live-session/interfaces/character.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { Avatar } from '@common/enums/avatar.enum';

import { countCompletedParticipants, countPendingParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import {
    CompleteCharacterCreationRequestDto,
    RoomFailureReason,
    RoomJoinedResponseDto,
    WaitingRoomEvent,
    WaitingRoomPlayerDto,
} from '@common/dto/room-event.dto';

/**
 * @interface ValidationResult
 * @description Result of validating a player and session for character creation
 */
interface ValidationResult {
    readonly isValid: boolean;
    readonly response?: RoomJoinedResponseDto;
    readonly lobby?: GameLobby;
}

/**
 * @interface CharacterCreationResult
 * @description Result of a character creation operation
 */
interface CharacterCreationResult {
    readonly success: boolean;
}

/**
 * @interface BroadcastStateResult
 * @description Result of broadcasting updated state to clients
 */
interface BroadcastStateResult {
    readonly success: boolean;
    readonly lobby?: GameLobby;
    readonly playerDtos?: WaitingRoomPlayerDto[];
}

/**
 * @interface SessionPlayerValidationParams
 * @description Parameters for validating a player in a session
 */
interface SessionPlayerValidationParams {
    readonly roomId: string;
    readonly playerId: string;
    readonly playerAvatar: Avatar;
}

/**
 * @interface ErrorResponseParams
 * @description Parameters for creating a standard error response
 */
interface ErrorResponseParams {
    readonly roomId: string;
    readonly playerId: string;
    readonly reason: RoomFailureReason;
    readonly message: string;
}

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class CharacterCreationGateway implements OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(CharacterCreationGateway.name);

    constructor(
        private readonly dependencies: SessionDependencies,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly gatewayServices: GatewayServicesConfig,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.CompleteCharacterCreation)
    handleCompleteCharacterCreation(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: CompleteCharacterCreationRequestDto,
    ): RoomJoinedResponseDto {
        try {
            const { roomId, playerName, playerAvatar, attributeModifier, attributes } = data;
            this.logger.log(`Character creation request from ${client.id} for session ${roomId}`);

            const validationParams: SessionPlayerValidationParams = {
                roomId,
                playerId: client.id,
                playerAvatar,
            };

            const validationResult = this.validateSessionAndPlayer(validationParams);
            if (!validationResult.isValid) {
                return validationResult.response;
            }

            const characterParams: CharacterCreationParams = {
                playerId: client.id,
                name: playerName,
                avatar: playerAvatar,
                attributeModifier,
                attributes,
            };

            const characterCreationResult = this.createCharacter(roomId, characterParams);
            if (!characterCreationResult.success) {
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }

            const broadcastResult = this.broadcastUpdatedState(roomId);
            if (!broadcastResult.success) {
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }

            this.logger.log(`Character creation completed for player ${client.id} in session ${roomId}`);
            return this.createSuccessResponse(broadcastResult);
        } catch (error) {
            this.handleGatewayError('Error completing character creation', error);
            return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
        }
    }

    afterInit(): void {
        this.logger.log('Character Creation Gateway initialized');
    }

    private createSuccessResponse(broadcastResult: BroadcastStateResult): RoomJoinedResponseDto {
        return {
            isJoined: true,
            hostId: broadcastResult.lobby.hostId,
            players: broadcastResult.playerDtos,
        };
    }

    private validateSessionAndPlayer(params: SessionPlayerValidationParams): ValidationResult {
        const { roomId, playerId, playerAvatar } = params;
        const lobby = this.dependencies.sessionRegistry.getSession(roomId);

        if (!lobby) {
            return this.createErrorResponse({
                roomId,
                playerId,
                reason: RoomFailureReason.RoomNotFound,
                message: `Room ${roomId} not found during character creation`,
            });
        }

        this.logRoomState(lobby);

        const playerInRoom = lobby.players.some((p) => p.id === playerId);
        if (!playerInRoom) {
            return this.createErrorResponse({
                roomId,
                playerId,
                reason: RoomFailureReason.PlayerAlreadyInRoom,
                message: `Player ${playerId} is not in room ${roomId} during character creation`,
            });
        }

        const completedPlayersCount = countCompletedParticipants(lobby.players);
        if (completedPlayersCount >= lobby.maxPlayers) {
            return this.createErrorResponse({
                roomId,
                playerId,
                reason: RoomFailureReason.RoomFull,
                message: `Room ${roomId} already has maximum number of completed players (${completedPlayersCount}/${lobby.maxPlayers})`,
            });
        }

        if (lobby.isLocked) {
            return this.createErrorResponse({
                roomId,
                playerId,
                reason: RoomFailureReason.RoomLocked,
                message: `Room ${roomId} is locked and does not accept new character completions`,
            });
        }

        if (!this.dependencies.avatarManager.isAvatarAvailable(roomId, playerAvatar)) {
            return this.createErrorResponse({
                roomId,
                playerId,
                reason: RoomFailureReason.PlayerAlreadyInRoom,
                message: `Avatar ${playerAvatar} is not available in room ${roomId}`,
            });
        }

        return { isValid: true, lobby };
    }

    private createErrorResponse(params: ErrorResponseParams): ValidationResult {
        const { message, reason } = params;
        this.logger.log(message);
        return {
            isValid: false,
            response: { isJoined: false, reason },
        };
    }

    private createCharacter(roomId: string, params: CharacterCreationParams): CharacterCreationResult {
        this.logger.log(`Completing character creation for player ${params.playerId} in room ${roomId}`);
        const completed = this.waitingRoomService.completeCharacterCreation(params);

        if (!completed) {
            this.logger.log(`Failed to complete character creation for player ${params.playerId}`);
            return { success: false };
        }

        this.logger.log(`Character creation completed successfully for player ${params.playerId}`);
        this.gatewayServices.lobbyBroadcast.broadcastAvailableCharacters(this.server, roomId);

        // Check if the room should be auto-locked after character creation
        this.checkRoomAutoLock(roomId);

        return { success: true };
    }

    /**
     * Checks if the room should be automatically locked after character creation
     * @param roomId The ID of the room to check
     */
    private checkRoomAutoLock(roomId: string): void {
        try {
            const lobby = this.dependencies.sessionRegistry.getSession(roomId);
            if (!lobby) {
                this.logger.warn(`Cannot check auto-lock: Room ${roomId} not found`);
                return;
            }

            if (lobby.isLocked) {
                this.logger.debug(`Room ${roomId} is already locked, skipping auto-lock check`);
                return;
            }

            const completedPlayersCount = countCompletedParticipants(lobby.players);
            if (completedPlayersCount >= lobby.maxPlayers) {
                this.logger.log(`Auto-locking room ${roomId}: ${completedPlayersCount}/${lobby.maxPlayers} players completed`);

                const locked = this.waitingRoomService.lockLobby(roomId);
                if (locked) {
                    // Broadcast lock status change directly
                    this.server.to(roomId).emit(WaitingRoomEvent.RoomLockStatusChanged, {
                        roomId,
                        isLocked: true,
                    });

                    this.logger.log(`Room ${roomId} has been automatically locked (reached max players)`);
                } else {
                    this.logger.warn(`Failed to auto-lock room ${roomId}`);
                }
            }
        } catch (error) {
            this.handleGatewayError('Error in auto-lock check', error);
        }
    }

    private broadcastUpdatedState(roomId: string): BroadcastStateResult {
        const lobby = this.dependencies.sessionRegistry.getSession(roomId);
        if (!lobby) {
            this.logger.log(`Failed to get lobby ${roomId} after character creation`);
            return { success: false };
        }

        this.logRoomState(lobby);

        const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(lobby.players);
        this.broadcastPlayersChanged(roomId, playerDtos);

        return { success: true, lobby, playerDtos };
    }

    private broadcastPlayersChanged(roomId: string, playerDtos: WaitingRoomPlayerDto[]): void {
        this.logger.log(`[BROADCAST] About to emit ${WaitingRoomEvent.PlayersChanged} to room ${roomId}`);
        this.server.to(roomId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId,
            participants: this.gatewayServices.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos),
        });
        this.logger.log(`[BROADCAST] Emitted ${WaitingRoomEvent.PlayersChanged} to room ${roomId}`);
    }

    private logRoomState(lobby: GameLobby): void {
        const completedPlayers = countCompletedParticipants(lobby.players);
        const pendingPlayers = countPendingParticipants(lobby.players);

        this.logger.debug(
            `Room ${lobby.channelId} state: ${completedPlayers} completed players, ${pendingPlayers} pending players, players: ${lobby.players
                .map((p) => p.id)
                .join(', ')}`,
        );
    }

    private handleGatewayError(message: string, error: unknown): void {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`${message}: ${errorMessage}`);
        if (error instanceof Error && error.stack) {
            this.logger.debug(error.stack);
        }
    }
}
