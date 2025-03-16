import { inject, Injectable, Signal } from '@angular/core';
import { RoomEventType } from '@app/enums/connection.enum';
import { CharacterCreationParams } from '@app/model/character';
import { LobbyCreationParams } from '@app/model/lobby';
import { CompleteLobbyParticipant } from '@app/model/participants';
import { Observable } from 'rxjs';
import { LobbyEventsService } from './lobby-events.service';
import { LobbyOperationsService } from './lobby-operations.service';
import { LobbyStateService } from './lobby-state.service';

/**
 * Facade service that provides a unified interface to lobby operations
 * Combines state, operations, and events management
 */
@Injectable({
    providedIn: 'root',
})
export class LobbyFacadeService {
    readonly players: Signal<CompleteLobbyParticipant[]>;
    readonly currentPlayerId: Signal<string | null>;
    readonly hostId: Signal<string | null>;
    readonly isHost: Signal<boolean>;
    readonly roomId: Signal<string | null>;
    readonly isConnected: Signal<boolean>;
    readonly accessCode: Signal<string | null>;
    readonly errorMessage: Signal<string | null>;

    readonly roomEvents$: Observable<{ type: RoomEventType }>;
    readonly roomEventType = RoomEventType;

    private readonly lobbyState = inject(LobbyStateService);
    private readonly operations = inject(LobbyOperationsService);
    private readonly events = inject(LobbyEventsService);

    constructor() {
        this.players = this.lobbyState.players;
        this.currentPlayerId = this.lobbyState.currentPlayerId;
        this.hostId = this.lobbyState.hostId;
        this.isHost = this.lobbyState.isHost;
        this.roomId = this.lobbyState.roomId;
        this.isConnected = this.lobbyState.isConnected;
        this.accessCode = this.lobbyState.accessCode;
        this.errorMessage = this.lobbyState.errorMessage;
        this.roomEvents$ = this.events.roomEvents$;
    }

    /**
     * Creates a new room
     * @param params Lobby creation parameters
     * @returns An observable that completes when the room is created
     */
    createRoom(params: LobbyCreationParams): Observable<void> {
        return this.operations.createRoom(params);
    }

    /**
     * Joins an existing room
     * @param roomId The room ID to join
     * @returns An observable that completes when the room is joined
     */
    joinRoom(roomId: string): Observable<void> {
        return this.operations.joinRoom(roomId);
    }

    /**
     * Completes character creation for a participant
     * @param params Character creation parameters
     * @returns An observable that completes when the character is created
     */
    completeCharacterCreation(params: CharacterCreationParams): Observable<void> {
        return this.operations.completeCharacterCreation(params);
    }

    /**
     * Leaves the current room
     * @param roomId The room ID to leave
     * @returns An observable that completes when the room is left
     */
    leaveRoom(roomId: string): Observable<void> {
        return this.operations.leaveRoom(roomId);
    }

    /**
     * Kicks a player from the room
     * @param playerId The player ID to kick
     * @returns An observable that completes when the player is kicked
     */
    kickPlayer(playerId: string): Observable<void> {
        return this.operations.kickPlayer(playerId);
    }

    /**
     * Starts a live session
     * @param roomId The room ID to start
     * @returns An observable that completes when the session is started
     */
    startLiveSession(roomId: string): Observable<void> {
        return this.operations.startLiveSession(roomId);
    }

    /**
     * Gets the current character
     * @returns The current character or null if not set
     */
    getCurrentCharacter(): CompleteLobbyParticipant | null {
        const currentId = this.currentPlayerId();
        if (!currentId) return null;
        return this.players().find((p) => p.id === currentId) ?? null;
    }

    /**
     * Updates the room state
     * @param roomId The room ID
     * @param playerId The current player ID
     * @param hostId The host ID
     */
    updateRoomState(roomId: string, playerId: string, hostId: string): void {
        this.lobbyState.updateRoomState(roomId, playerId, hostId);
    }

    /**
     * Resets the room state
     */
    resetRoomState(): void {
        this.lobbyState.resetRoomState();
    }

    /**
     * Sets the error message
     * @param message The error message
     */
    setErrorMessage(message: string): void {
        this.lobbyState.setErrorMessage(message);
    }

    /**
     * Clears the error message
     */
    clearErrorMessage(): void {
        this.lobbyState.clearErrorMessage();
    }

    /**
     * Sets the connection status
     * @param isConnected Whether the user is connected
     */
    setConnectionStatus(isConnected: boolean): void {
        this.lobbyState.updateConnectionStatus(isConnected);
    }

    /**
     * Updates the player list
     * @param players The new player list
     */
    updatePlayers(players: CompleteLobbyParticipant[]): void {
        this.lobbyState.updatePlayers(players);
    }

    /**
     * Emits a room event
     * @param type The event type
     * @param data Optional event data
     */
    emitRoomEvent<T>(type: RoomEventType, data?: T): void {
        this.events.emitRoomEvent(type, data);
    }

    /**
     * Performs a complete cleanup of all resources and state
     * Unsubscribes from all observables and resets state to initial values
     */
    cleanup(): void {
        this.lobbyState.resetRoomState();
    }
}
