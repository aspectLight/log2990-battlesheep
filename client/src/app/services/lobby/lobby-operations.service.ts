import { Injectable, inject } from '@angular/core';
import { LobbyOperationError } from '@app/enums/lobby.enum';
import { CharacterCreationParams } from '@app/model/character';
import { LobbyCreationParams } from '@app/model/lobby';
import { CharacterSessionMapperService } from '@app/services/character-session-mapper.service';
import { UserRoleService } from '@app/services/user-role.service';
import { SocketClientService } from '@app/services/websockets/socket-client.service';
import { WaitingRoomSocketService } from '@app/services/websockets/waiting-room-socket.service';
import { Observable, catchError, map, tap } from 'rxjs';
import { LobbyErrorHandlerService } from './lobby-error-handler.service';
import { LobbyStateService } from './lobby-state.service';

/**
 * Service responsible for lobby operations
 * Handles creating, joining, leaving rooms and other operations
 */
@Injectable({
    providedIn: 'root',
})
export class LobbyOperationsService {
    private readonly socketService = inject(WaitingRoomSocketService);
    private readonly socketClient = inject(SocketClientService);
    private readonly lobbyState = inject(LobbyStateService);
    private readonly errorHandler = inject(LobbyErrorHandlerService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly characterMapper = inject(CharacterSessionMapperService);

    /**
     * Creates a new room
     * @param params Lobby creation parameters
     * @returns An observable that completes when the room is created
     */
    createRoom(params: LobbyCreationParams): Observable<void> {
        this.lobbyState.clearErrorMessage();

        const [socketId, socketError] = this.errorHandler.validateSocketId();
        if (socketError) return socketError;

        this.lobbyState.updateHostId(socketId);
        const request = this.characterMapper.mapLobbyParamsToCreateRoomRequest(params);

        return this.socketService.createRoom(request).pipe(
            tap((response) => {
                if (!response.roomId) {
                    throw new Error(LobbyOperationError.UnknownError);
                }
                this.socketClient.registerPlayerWithRoom(response.roomId, socketId);
                this.lobbyState.updateRoomState(response.roomId, socketId, socketId);
            }),
            catchError((error) => this.errorHandler.handleOperationError(error)),
            map(() => void 0),
        );
    }

    /**
     * Joins an existing room
     * @param roomId The room ID to join
     * @returns An observable that completes when the room is joined
     */
    joinRoom(roomId: string): Observable<void> {
        const roleError = this.validateParticipantRole();
        if (roleError) return roleError;

        this.userRoleService.setParticipant();
        this.lobbyState.clearErrorMessage();

        const [socketId, socketError] = this.errorHandler.validateSocketId();
        if (socketError) return socketError;

        return this.socketService.joinRoom({ roomId, accessCode: roomId }).pipe(
            tap((response) => {
                if (!response.isJoined) {
                    throw new Error(response.reason ?? LobbyOperationError.UnknownError);
                }
                this.socketClient.registerPlayerWithRoom(roomId, socketId);
                this.lobbyState.updateRoomState(roomId, socketId, response.hostId ?? '');
            }),
            catchError((error) => this.errorHandler.handleOperationError(error)),
            map(() => void 0),
        );
    }

    /**
     * Leaves the current room
     * @param roomId The room ID to leave
     * @returns An observable that completes when the room is left
     */
    leaveRoom(roomId: string): Observable<void> {
        this.lobbyState.clearErrorMessage();

        const [socketId, socketError] = this.errorHandler.validateSocketId();
        if (socketError) return socketError;

        return new Observable<void>((subscriber) => {
            try {
                this.socketService.leaveRoom({ roomId, playerId: socketId });
                this.lobbyState.resetRoomState();
                subscriber.next();
                subscriber.complete();
            } catch (error) {
                subscriber.error(error);
            }
        }).pipe(catchError((error) => this.errorHandler.handleOperationError(error)));
    }

    /**
     * Kicks a player from the room
     * @param playerId The player ID to kick
     * @returns An observable that completes when the player is kicked
     */
    kickPlayer(playerId: string): Observable<void> {
        const roleError = this.validateCreatorRole();
        if (roleError) return roleError;

        this.lobbyState.clearErrorMessage();

        const [roomId, roomError] = this.errorHandler.validateRoomId();
        if (roomError) return roomError;

        const [, socketError] = this.errorHandler.validateSocketId();
        if (socketError) return socketError;

        return this.socketService.kickPlayer({ roomId, playerId }).pipe(
            tap((response) => {
                if (!response.success) {
                    throw new Error(LobbyOperationError.UnknownError);
                }
            }),
            catchError((error) => this.errorHandler.handleOperationError(error)),
            map(() => void 0),
        );
    }

    /**
     * Completes character creation for the current player
     * @param params Character creation parameters
     * @returns An observable that completes when the character is created
     */
    completeCharacterCreation(params: CharacterCreationParams): Observable<void> {
        if (!this.userRoleService.isParticipant() && !this.userRoleService.isCreator()) {
            return this.errorHandler.handleError(LobbyOperationError.NotParticipant);
        }

        this.lobbyState.clearErrorMessage();

        const [roomId, roomError] = this.errorHandler.validateRoomId();
        if (roomError) return roomError;

        const request = {
            roomId,
            playerName: params.name,
            playerAvatar: params.avatar,
            attributeModifier: params.attributeModifier,
            attributes: params.attributes,
        };

        return this.socketService.completeCharacterCreation(request).pipe(
            tap((response) => {
                if (!response.isJoined) {
                    throw new Error(response.reason ?? LobbyOperationError.UnknownError);
                }

                const socketId = this.socketClient.getSocketId();
                if (!socketId) {
                    throw new Error(LobbyOperationError.SocketNotEstablished);
                }

                this.lobbyState.updateHostId(response.hostId ?? '');
                this.lobbyState.updateConnectionStatus(true);

                if (socketId === response.hostId) {
                    this.userRoleService.setCreator();
                }
            }),
            catchError((error) => this.errorHandler.handleOperationError(error)),
            map(() => void 0),
        );
    }

    /**
     * Starts a live session
     * @param roomId The room ID to start
     * @returns An observable that completes when the session is started
     */
    startLiveSession(roomId: string): Observable<void> {
        this.lobbyState.clearErrorMessage();

        const roleError = this.validateCreatorRole();
        if (roleError) return roleError;

        return this.socketService.startLiveSession(roomId).pipe(
            tap((response) => {
                if (!response.success) {
                    throw new Error(response.reason ?? LobbyOperationError.UnknownError);
                }
            }),
            catchError((error) => this.errorHandler.handleOperationError(error)),
            map(() => void 0),
        );
    }

    /**
     * Validates that the current user has the creator role
     * @returns Null if valid, or an error observable if not a creator
     */
    private validateCreatorRole(): Observable<never> | null {
        return this.errorHandler.validateIsCreator();
    }

    /**
     * Validates that the current user has the participant role
     * @returns Null if valid, or an error observable if not a participant
     */
    private validateParticipantRole(): Observable<never> | null {
        if (!this.userRoleService.isParticipant()) {
            return this.errorHandler.handleError(LobbyOperationError.NotParticipant);
        }
        return null;
    }
}
