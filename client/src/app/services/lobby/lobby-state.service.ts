import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import { CompleteLobbyParticipant } from '@app/model/participants';
import { SocketClientService } from '@app/services/websockets/socket-client.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

interface LobbyState {
    readonly players: CompleteLobbyParticipant[];
    readonly currentPlayerId: string | null;
    readonly hostId: string | null;
    readonly roomId: string | null;
    readonly isConnected: boolean;
    readonly accessCode: string | null;
    readonly errorMessage: string | null;
}

/**
 * Service responsible for managing the state of the lobby
 * Maintains all state as signals and provides computed values
 */
@Injectable({
    providedIn: 'root',
})
export class LobbyStateService implements OnDestroy {
    readonly players = computed(() => this.lobbySignal().players);
    readonly currentPlayerId = computed(() => this.lobbySignal().currentPlayerId);
    readonly hostId = computed(() => this.lobbySignal().hostId);
    readonly roomId = computed(() => this.lobbySignal().roomId);
    readonly isConnected = computed(() => this.lobbySignal().isConnected);
    readonly isHost = computed(() => this.currentPlayerId() === this.hostId());
    readonly accessCode = computed(() => this.lobbySignal().accessCode);
    readonly errorMessage = computed(() => this.lobbySignal().errorMessage);

    private readonly lobbySignal = signal<LobbyState>({
        players: [],
        currentPlayerId: null,
        hostId: null,
        roomId: null,
        isConnected: false,
        accessCode: null,
        errorMessage: null,
    });

    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {
        this.setupSocketIdSubscription();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    /**
     * Updates the player list in the lobby state
     * @param players The new list of players
     */
    updatePlayers(players: CompleteLobbyParticipant[]): void {
        this.lobbySignal.update((state) => ({ ...state, players }));
    }

    /**
     * Updates the current player ID in the lobby state
     * @param playerId The player ID to set
     */
    updateCurrentPlayerId(playerId: string): void {
        this.lobbySignal.update((state) => ({ ...state, currentPlayerId: playerId }));
    }

    /**
     * Updates the host ID in the lobby state
     * @param hostId The host ID to set
     */
    updateHostId(hostId: string): void {
        this.lobbySignal.update((state) => ({ ...state, hostId }));
    }

    /**
     * Updates the room ID in the lobby state
     * @param roomId The room ID to set
     * @param accessCode The access code to set (defaults to the room ID)
     */
    updateRoomId(roomId: string, accessCode?: string): void {
        this.lobbySignal.update((state) => ({
            ...state,
            roomId,
            accessCode: accessCode ?? roomId,
        }));
    }

    /**
     * Updates the connection status in the lobby state
     * @param isConnected Whether the user is connected to the room
     */
    updateConnectionStatus(isConnected: boolean): void {
        this.lobbySignal.update((state) => ({ ...state, isConnected }));
    }

    /**
     * Sets an error message in the lobby state
     * @param errorMessage The error message to set
     */
    setErrorMessage(errorMessage: string): void {
        this.lobbySignal.update((state) => ({ ...state, errorMessage }));
    }

    /**
     * Clears the error message in the lobby state
     */
    clearErrorMessage(): void {
        this.lobbySignal.update((state) => ({ ...state, errorMessage: null }));
    }

    /**
     * Updates the complete room state with multiple properties
     * @param roomId The room ID
     * @param playerId The current player ID
     * @param hostId The host ID
     */
    updateRoomState(roomId: string, playerId: string, hostId: string): void {
        this.lobbySignal.update((state) => ({
            ...state,
            roomId,
            currentPlayerId: playerId,
            hostId,
            isConnected: true,
            accessCode: roomId,
        }));
    }

    /**
     * Resets the room state to its initial values
     * Keeps the current player ID
     */
    resetRoomState(): void {
        const currentPlayerId = this.currentPlayerId();
        this.lobbySignal.update((state) => ({
            ...state,
            players: [],
            hostId: null,
            roomId: null,
            isConnected: false,
            accessCode: null,
            errorMessage: null,
            currentPlayerId,
        }));
    }

    /**
     * Gets the complete lobby state
     * @returns The current lobby state
     */
    getState(): LobbyState {
        return this.lobbySignal();
    }

    private setupSocketIdSubscription(): void {
        this.socketClient
            .getSocketId$(this.destroy$)
            .pipe(takeUntil(this.destroy$))
            .subscribe((socketId) => {
                if (socketId) {
                    this.updateCurrentPlayerId(socketId);
                }
            });
    }
}
