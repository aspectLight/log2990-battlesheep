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
            const { roomId, playerAvatar } = data;
            this.logger.log(`Character creation request from ${client.id} for session ${roomId}`);

            const validationResult = this.validateCharacterCreationRequest(roomId, client.id, playerAvatar);
            if (!validationResult.isValid) {
                return validationResult.response;
            }

            const characterParams = this.buildCharacterParams(client.id, data);
            const characterCreationResult = this.processCharacterCreation(roomId, characterParams);
            if (!characterCreationResult.success) {
                return this.createFailureResponse(RoomFailureReason.RoomNotFound);
            }

            return this.handleStateUpdate(roomId);
        } catch (error) {
            return this.handleCreationError(error);
        }
    }

    afterInit(): void {
        this.logger.log('Character Creation Gateway initialized');
    }

    private buildCharacterParams(playerId: string, data: CompleteCharacterCreationRequestDto): CharacterCreationParams {
        const { playerName, playerAvatar, attributeModifier, attributes } = data;
        return {
            playerId,
            name: playerName,
            avatar: playerAvatar,
            attributeModifier,
            attributes,
        };
    }

    private createFailureResponse(reason: RoomFailureReason): RoomJoinedResponseDto {
        return { isJoined: false, reason };
    }

    private handleCreationError(error: unknown): RoomJoinedResponseDto {
        this.handleGatewayError('Error completing character creation', error);
        return this.createFailureResponse(RoomFailureReason.RoomNotFound);
    }

    private validateCharacterCreationRequest(roomId: string, playerId: string, playerAvatar: Avatar): ValidationResult {
        const params: SessionPlayerValidationParams = {
            roomId,
            playerId,
            playerAvatar,
        };

        return this.validateSessionAndPlayer(params);
    }

    private processCharacterCreation(roomId: string, characterParams: CharacterCreationParams): CharacterCreationResult {
        this.logger.log(`Completing character creation for player ${characterParams.playerId} in room ${roomId}`);
        const completed = this.waitingRoomService.completeCharacterCreation(characterParams);

        if (!completed) {
            this.logger.log(`Failed to complete character creation for player ${characterParams.playerId}`);
            return { success: false };
        }

        this.logger.log(`Character creation completed successfully for player ${characterParams.playerId}`);
        this.gatewayServices.lobbyBroadcast.broadcastAvailableCharacters(this.server, roomId);

        this.checkRoomAutoLock(roomId);

        return { success: true };
    }

    private handleStateUpdate(roomId: string): RoomJoinedResponseDto {
        const broadcastResult = this.getUpdatedStateInfo(roomId);

        if (!this.isStateUpdateSuccessful(broadcastResult)) {
            return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
        }

        return this.generateSuccessResponse(roomId, broadcastResult);
    }

    private getUpdatedStateInfo(roomId: string): BroadcastStateResult {
        return this.broadcastUpdatedState(roomId);
    }

    private isStateUpdateSuccessful(result: BroadcastStateResult): boolean {
        return result.success;
    }

    private generateSuccessResponse(roomId: string, broadcastResult: BroadcastStateResult): RoomJoinedResponseDto {
        this.logger.log(`Character creation completed for session ${roomId}`);
        return this.createSuccessResponse(broadcastResult);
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

        const validations: ValidationResult[] = this.runValidationSequence(roomId, playerId, playerAvatar);
        const failedValidation = validations.find((result) => !result.isValid);

        if (failedValidation) {
            return failedValidation;
        }

        const validLobby = validations.find((result) => result.lobby !== undefined)?.lobby;
        return { isValid: true, lobby: validLobby };
    }

    private runValidationSequence(roomId: string, playerId: string, playerAvatar: Avatar): ValidationResult[] {
        const lobbyResult = this.validateLobbyExists(roomId, playerId);
        if (!lobbyResult.isValid) {
            return [lobbyResult];
        }

        const lobby = lobbyResult.lobby;
        this.logRoomState(lobby);

        return [
            lobbyResult,
            this.validatePlayerInRoom(lobby, playerId, roomId),
            this.validateRoomCapacity(lobby, playerId, roomId),
            this.validateRoomNotLocked(lobby, playerId, roomId),
            this.validateAvatarAvailability(roomId, playerAvatar, playerId),
        ];
    }

    private validateLobbyExists(roomId: string, playerId: string): ValidationResult {
        const lobby = this.dependencies.sessionRegistry.getSession(roomId);

        if (!lobby) {
            return this.createErrorResponse({
                roomId,
                playerId,
                reason: RoomFailureReason.RoomNotFound,
                message: `Room ${roomId} not found during character creation`,
            });
        }

        return { isValid: true, lobby };
    }

    private validatePlayerInRoom(lobby: GameLobby, playerId: string, roomId: string): ValidationResult {
        const playerInRoom = lobby.players.some((p) => p.id === playerId);

        if (!playerInRoom) {
            return this.createErrorResponse({
                roomId,
                playerId,
                reason: RoomFailureReason.PlayerAlreadyInRoom,
                message: `Player ${playerId} is not in room ${roomId} during character creation`,
            });
        }

        return { isValid: true, lobby };
    }

    private validateRoomCapacity(lobby: GameLobby, playerId: string, roomId: string): ValidationResult {
        const completedPlayersCount = countCompletedParticipants(lobby.players);

        if (completedPlayersCount >= lobby.maxPlayers) {
            return this.createErrorResponse({
                roomId,
                playerId,
                reason: RoomFailureReason.RoomFull,
                message: `Room ${roomId} already has maximum number of completed players (${completedPlayersCount}/${lobby.maxPlayers})`,
            });
        }

        return { isValid: true, lobby };
    }

    private validateRoomNotLocked(lobby: GameLobby, playerId: string, roomId: string): ValidationResult {
        if (lobby.isLocked) {
            return this.createErrorResponse({
                roomId,
                playerId,
                reason: RoomFailureReason.RoomLocked,
                message: `Room ${roomId} is locked and does not accept new character completions`,
            });
        }

        return { isValid: true, lobby };
    }

    private validateAvatarAvailability(roomId: string, playerAvatar: Avatar, playerId: string): ValidationResult {
        if (!this.dependencies.avatarManager.isAvatarAvailable(roomId, playerAvatar)) {
            return this.createErrorResponse({
                roomId,
                playerId,
                reason: RoomFailureReason.PlayerAlreadyInRoom,
                message: `Avatar ${playerAvatar} is not available in room ${roomId}`,
            });
        }

        return { isValid: true };
    }

    private createErrorResponse(params: ErrorResponseParams): ValidationResult {
        const { message, reason } = params;
        this.logger.log(message);
        return {
            isValid: false,
            response: { isJoined: false, reason },
        };
    }

    private checkRoomAutoLock(roomId: string): void {
        try {
            const lobby = this.getLobbyForAutoLock(roomId);
            if (!lobby) {
                return;
            }

            if (this.shouldLockRoom(lobby)) {
                this.performRoomLock(roomId);
            }
        } catch (error) {
            this.handleGatewayError('Error in auto-lock check', error);
        }
    }

    private getLobbyForAutoLock(roomId: string): GameLobby | null {
        const lobby = this.dependencies.sessionRegistry.getSession(roomId);
        if (!lobby) {
            this.logger.warn(`Cannot check auto-lock: Room ${roomId} not found`);
            return null;
        }

        if (lobby.isLocked) {
            this.logger.debug(`Room ${roomId} is already locked, skipping auto-lock check`);
            return null;
        }

        return lobby;
    }

    private shouldLockRoom(lobby: GameLobby): boolean {
        const completedPlayersCount = countCompletedParticipants(lobby.players);
        return completedPlayersCount >= lobby.maxPlayers;
    }

    private performRoomLock(roomId: string): void {
        const lobby = this.dependencies.sessionRegistry.getSession(roomId);
        const completedPlayersCount = countCompletedParticipants(lobby.players);

        this.logger.log(`Auto-locking room ${roomId}: ${completedPlayersCount}/${lobby.maxPlayers} players completed`);

        if (this.tryLockRoom(roomId)) {
            this.notifyRoomLockStatusChanged(roomId);
        }
    }

    private tryLockRoom(roomId: string): boolean {
        const locked = this.waitingRoomService.lockLobby(roomId);
        if (!locked) {
            this.logger.warn(`Failed to auto-lock room ${roomId}`);
        }
        return locked;
    }

    private notifyRoomLockStatusChanged(roomId: string): void {
        this.server.to(roomId).emit(WaitingRoomEvent.RoomLockStatusChanged, {
            roomId,
            isLocked: true,
        });

        this.logger.log(`Room ${roomId} has been automatically locked (reached max players)`);
    }

    private broadcastUpdatedState(roomId: string): BroadcastStateResult {
        const lobby = this.getLobbyForBroadcast(roomId);
        if (!lobby) {
            return { success: false };
        }
        return this.processBroadcastUpdates(roomId, lobby);
    }

    private getLobbyForBroadcast(roomId: string): GameLobby | null {
        const lobby = this.dependencies.sessionRegistry.getSession(roomId);
        if (!lobby) {
            this.logger.log(`Failed to get lobby ${roomId} after character creation`);
            return null;
        }

        this.logRoomState(lobby);
        return lobby;
    }

    private processBroadcastUpdates(roomId: string, lobby: GameLobby): BroadcastStateResult {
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
