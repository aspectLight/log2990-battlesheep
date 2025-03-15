import { Injectable, inject } from '@angular/core';
import { LobbyError } from '@app/enums/lobby.enum';
import { SocketClientService } from '@app/services/websockets/socket-client.service';
import { Observable, throwError } from 'rxjs';
import { LobbyStateService } from './lobby-state.service';

type ValidationResult<T> = [T, Observable<never>] | [T, null];

/**
 * Service responsible for handling errors in the lobby
 * Centralizes error handling and validation logic
 */
@Injectable({
    providedIn: 'root',
})
export class LobbyErrorHandlerService {
    private readonly lobbyState = inject(LobbyStateService);
    private readonly socketClient = inject(SocketClientService);

    /**
     * Handles an error by setting the error message and returning an observable that errors
     * @param errorMessage The error message
     * @returns An observable that immediately errors with the provided message
     */
    handleError(errorMessage: string): Observable<never> {
        this.lobbyState.setErrorMessage(errorMessage);
        return throwError(() => new Error(errorMessage));
    }

    /**
     * Handles a room operation error with appropriate logging and state updates
     * @param error The error object
     * @param defaultMessage Default message to use if error doesn't have a message
     * @returns An observable that immediately errors
     */
    handleOperationError(error: unknown, defaultMessage = LobbyError.UnknownError): Observable<never> {
        const errorMessage = error instanceof Error ? error.message : defaultMessage;
        this.lobbyState.setErrorMessage(errorMessage);
        return throwError(() => new Error(errorMessage));
    }

    /**
     * Validates that a socket ID exists
     * @returns A tuple with the socket ID and null if valid, or an empty string and an error observable if invalid
     */
    validateSocketId(): ValidationResult<string> {
        const socketId = this.socketClient.getSocketId();
        if (!socketId) {
            return ['', this.handleError(LobbyError.SocketNotEstablished)];
        }
        return [socketId, null];
    }

    /**
     * Validates that a room ID exists
     * @returns A tuple with the room ID and null if valid, or an empty string and an error observable if invalid
     */
    validateRoomId(): ValidationResult<string> {
        const roomId = this.lobbyState.roomId();
        if (!roomId) {
            return ['', this.handleError(LobbyError.MissingRoomId)];
        }
        return [roomId, null];
    }

    /**
     * Validates that the current user is the host/creator of the room
     * @returns Null if valid, or an error observable if not a creator
     */
    validateIsCreator(): Observable<never> | null {
        if (!this.lobbyState.isHost()) {
            return this.handleError(LobbyError.NotCreator);
        }
        return null;
    }

    /**
     * Validates that the current user is a participant (not necessarily the host)
     * @returns Null if valid, or an error observable if not a participant
     */
    validateIsParticipant(): Observable<never> | null {
        const currentId = this.lobbyState.currentPlayerId();
        const players = this.lobbyState.players();
        const isParticipant = players.some((p) => p.id === currentId);

        if (!isParticipant) {
            return this.handleError(LobbyError.NotParticipant);
        }
        return null;
    }
}
