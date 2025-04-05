import { Injectable, inject } from '@angular/core';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ValidationResult } from '@app/types/lobby-validation.type';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Observable, throwError } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class LobbyErrorHandlerService {
    private readonly lobbyState = inject(LobbyStateService);
    private readonly socketClient = inject(SocketClientService);

    handleError(errorCode: RoomFailureReason): Observable<never> {
        this.lobbyState.setErrorCode(errorCode);
        return throwError(() => new Error(errorCode));
    }

    handleOperationError(error: unknown, defaultError = RoomFailureReason.ServerError): Observable<never> {
        let errorCode = defaultError;
        const errorMessage = error instanceof Error ? error.message : String(error);

        const matchingError = Object.values(RoomFailureReason).find((value) => typeof value === 'string' && errorMessage.includes(value));

        if (matchingError) {
            for (const key in RoomFailureReason) {
                if (RoomFailureReason[key as keyof typeof RoomFailureReason] === matchingError) {
                    errorCode = RoomFailureReason[key as keyof typeof RoomFailureReason];
                    break;
                }
            }
        }

        this.lobbyState.setErrorCode(errorCode);
        return throwError(() => new Error(errorCode));
    }

    validateSocketId(): ValidationResult<string> {
        const socketId = this.socketClient.getSocketId();
        if (!socketId) {
            return ['', this.handleError(RoomFailureReason.ServerError)];
        }
        return [socketId, null];
    }

    validateRoomId(): ValidationResult<string> {
        const roomId = this.lobbyState.roomId();
        if (!roomId) {
            return ['', this.handleError(RoomFailureReason.RoomNotFound)];
        }
        return [roomId, null];
    }

    validateIsCreator(): Observable<never> | null {
        if (!this.lobbyState.isHost()) {
            return this.handleError(RoomFailureReason.NotAdmin);
        }
        return null;
    }

    validateIsParticipant(): Observable<never> | null {
        const currentId = this.lobbyState.currentPlayerId();
        const players = this.lobbyState.players();
        const isParticipant = players.some((p) => p.id === currentId);

        if (!isParticipant) {
            return this.handleError(RoomFailureReason.PlayerAlreadyInRoom);
        }
        return null;
    }
}
