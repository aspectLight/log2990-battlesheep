import { Injectable, inject } from '@angular/core';
import { CharacterCreationParams } from '@app/models/character';
import { LobbyCreationParams } from '@app/models/lobby';
import { CharacterSessionMapperService } from '@app/services/character-session-mapper/character-session-mapper.service';
import { LobbyErrorHandlerService } from '@app/services/lobby-error-handler/lobby-error-handler.service';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Observable, catchError, map, tap } from 'rxjs';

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

    createRoom(params: LobbyCreationParams): Observable<void> {
        this.lobbyState.clearErrorCode();

        const [socketId, socketError] = this.errorHandler.validateSocketId();
        if (socketError) return socketError;

        this.lobbyState.updateHostId(socketId);
        const request = this.characterMapper.mapLobbyParamsToCreateRoomRequest(params);

        return this.socketService.createRoom(request).pipe(
            tap((response) => {
                if (!response.roomId) {
                    throw new Error(RoomFailureReason.ServerError);
                }
                this.socketClient.registerPlayerWithRoom(response.roomId, socketId);
                this.lobbyState.updateRoomState(response.roomId, socketId, socketId);
            }),
            catchError((error) => this.errorHandler.handleOperationError(error)),
            map(() => void 0),
        );
    }

    joinRoom(roomId: string): Observable<void> {
        const roleError = this.validateParticipantRole();
        if (roleError) return roleError;

        this.userRoleService.setParticipant();
        this.lobbyState.clearErrorCode();

        const [socketId, socketError] = this.errorHandler.validateSocketId();
        if (socketError) return socketError;

        return this.socketService.joinRoom({ roomId, accessCode: roomId }).pipe(
            tap((response) => {
                if (!response.isJoined) {
                    throw new Error(response.reason ?? RoomFailureReason.ServerError);
                }
                this.socketClient.registerPlayerWithRoom(roomId, socketId);
                this.lobbyState.updateRoomState(roomId, socketId, response.hostId ?? '');
            }),
            catchError((error) => this.errorHandler.handleOperationError(error)),
            map(() => void 0),
        );
    }

    leaveRoom(roomId: string): Observable<void> {
        this.lobbyState.clearErrorCode();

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

    kickPlayer(playerId: string): Observable<void> {
        const roleError = this.validateCreatorRole();
        if (roleError) return roleError;

        this.lobbyState.clearErrorCode();

        const [roomId, roomError] = this.errorHandler.validateRoomId();
        if (roomError) return roomError;

        const [, socketError] = this.errorHandler.validateSocketId();
        if (socketError) return socketError;

        return this.socketService.kickPlayer({ roomId, playerId }).pipe(
            tap((response) => {
                if (!response.success) {
                    throw new Error(RoomFailureReason.ServerError);
                }
            }),
            catchError((error) => this.errorHandler.handleOperationError(error)),
            map(() => void 0),
        );
    }

    completeCharacterCreation(params: CharacterCreationParams): Observable<void> {
        if (!this.userRoleService.isParticipant() && !this.userRoleService.isCreator()) {
            return this.errorHandler.handleError(RoomFailureReason.PlayerAlreadyInRoom);
        }

        this.lobbyState.clearErrorCode();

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
                    throw new Error(response.reason ?? RoomFailureReason.ServerError);
                }

                const socketId = this.socketClient.getSocketId();
                if (!socketId) {
                    throw new Error(RoomFailureReason.ServerError);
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

    startLiveSession(roomId: string): Observable<void> {
        this.lobbyState.clearErrorCode();

        const roleError = this.validateCreatorRole();
        if (roleError) return roleError;

        return this.socketService.startLiveSession(roomId).pipe(
            tap((response) => {
                if (!response.success) {
                    const error = new Error(response.reason ?? RoomFailureReason.ServerError) as Error & { reason?: string };
                    if (response.reason) {
                        error.reason = response.reason;
                    }
                    throw error;
                }
            }),
            catchError((error) => this.errorHandler.handleOperationError(error)),
            map(() => void 0),
        );
    }

    private validateCreatorRole(): Observable<never> | null {
        return this.errorHandler.validateIsCreator();
    }

    private validateParticipantRole(): Observable<never> | null {
        if (!this.userRoleService.isParticipant()) {
            return this.errorHandler.handleError(RoomFailureReason.PlayerAlreadyInRoom);
        }
        return null;
    }
}
