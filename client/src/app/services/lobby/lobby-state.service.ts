import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import { CompleteLobbyParticipant } from '@app/model/participants';
import { SocketClientService } from '@app/services/websockets/socket-client.service';
import { RoomFailureReason } from '@common/dto/room-event.dto';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

interface LobbyState {
    readonly players: CompleteLobbyParticipant[];
    readonly currentPlayerId: string | null;
    readonly hostId: string | null;
    readonly roomId: string | null;
    readonly isConnected: boolean;
    readonly accessCode: string | null;
    readonly errorCode: RoomFailureReason | null;
}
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
    readonly errorCode = computed(() => this.lobbySignal().errorCode);

    private readonly lobbySignal = signal<LobbyState>({
        players: [],
        currentPlayerId: null,
        hostId: null,
        roomId: null,
        isConnected: false,
        accessCode: null,
        errorCode: null,
    });

    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {
        this.setupSocketIdSubscription();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    updatePlayers(players: CompleteLobbyParticipant[]): void {
        this.lobbySignal.update((state) => ({ ...state, players }));
    }

    updateCurrentPlayerId(playerId: string): void {
        this.lobbySignal.update((state) => ({ ...state, currentPlayerId: playerId }));
    }

    updateHostId(hostId: string): void {
        this.lobbySignal.update((state) => ({ ...state, hostId }));
    }

    updateRoomId(roomId: string, accessCode?: string): void {
        this.lobbySignal.update((state) => ({
            ...state,
            roomId,
            accessCode: accessCode ?? roomId,
        }));
    }

    updateConnectionStatus(isConnected: boolean): void {
        this.lobbySignal.update((state) => ({ ...state, isConnected }));
    }

    setErrorCode(errorCode: RoomFailureReason): void {
        this.lobbySignal.update((state) => ({ ...state, errorCode }));
    }

    clearErrorCode(): void {
        this.lobbySignal.update((state) => ({ ...state, errorCode: null }));
    }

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

    resetRoomState(): void {
        this.lobbySignal.update((state) => ({
            ...state,
            players: [],
            currentPlayerId: null,
            hostId: null,
            roomId: null,
            isConnected: false,
            accessCode: null,
            errorCode: null,
        }));
    }

    getState(): LobbyState {
        return this.lobbySignal();
    }

    private setupSocketIdSubscription(): void {
        this.socketClient
            .getSocketId$(this.destroy$)
            .pipe(takeUntil(this.destroy$))
            .subscribe((socketId: string | null) => {
                if (socketId) {
                    this.updateCurrentPlayerId(socketId);
                }
            });
    }
}
