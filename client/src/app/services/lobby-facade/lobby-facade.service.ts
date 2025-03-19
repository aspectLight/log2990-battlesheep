import { inject, Injectable, Signal } from '@angular/core';
import { RoomEventType } from '@app/enums/connection.enum';
import { CharacterCreationParams } from '@app/models/character';
import { LobbyCreationParams } from '@app/models/lobby';
import { CompleteLobbyParticipant } from '@app/models/participants';
import { LobbyEventsService } from '@app/services/lobby-events/lobby-events.service';
import { LobbyOperationsService } from '@app/services/lobby-operations/lobby-operations.service';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Observable } from 'rxjs';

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
    readonly errorCode: Signal<RoomFailureReason | null>;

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
        this.errorCode = this.lobbyState.errorCode;
        this.roomEvents$ = this.events.roomEvents$;
    }

    createRoom(params: LobbyCreationParams): Observable<void> {
        return this.operations.createRoom(params);
    }

    joinRoom(roomId: string): Observable<void> {
        return this.operations.joinRoom(roomId);
    }

    completeCharacterCreation(params: CharacterCreationParams): Observable<void> {
        return this.operations.completeCharacterCreation(params);
    }

    leaveRoom(roomId: string): Observable<void> {
        return this.operations.leaveRoom(roomId);
    }

    kickPlayer(playerId: string): Observable<void> {
        return this.operations.kickPlayer(playerId);
    }

    startLiveSession(roomId: string): Observable<void> {
        return this.operations.startLiveSession(roomId);
    }

    getCurrentCharacter(): CompleteLobbyParticipant | null {
        const currentId = this.currentPlayerId();
        if (!currentId) return null;
        return this.players().find((p) => p.id === currentId) ?? null;
    }

    updateRoomState(roomId: string, playerId: string, hostId: string): void {
        this.lobbyState.updateRoomState(roomId, playerId, hostId);
    }

    resetRoomState(): void {
        this.lobbyState.resetRoomState();
    }

    setErrorCode(errorCode: RoomFailureReason): void {
        this.lobbyState.setErrorCode(errorCode);
    }

    clearErrorCode(): void {
        this.lobbyState.clearErrorCode();
    }

    setConnectionStatus(isConnected: boolean): void {
        this.lobbyState.updateConnectionStatus(isConnected);
    }

    updatePlayers(players: CompleteLobbyParticipant[]): void {
        this.lobbyState.updatePlayers(players);
    }

    emitRoomEvent<T>(type: RoomEventType, data?: T): void {
        this.events.emitRoomEvent(type, data);
    }

    cleanup(): void {
        this.lobbyState.resetRoomState();
    }
}
