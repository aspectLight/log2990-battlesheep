import { Injectable, inject } from '@angular/core';
import { RoomEventType } from '@app/enums/connection.enum';
import { ParticipantMapperService } from '@app/services/participant-mapper.service';
import { WaitingRoomDtoMapperService } from '@app/services/waiting-room-dto-mapper.service';
import { WaitingRoomSocketService } from '@app/services/websockets/waiting-room-socket.service';
import { AdminLeftNotificationDto } from '@common/dto/session/events/admin-left-notification.dto';
import { PlayerKickedNotificationDto } from '@common/dto/session/events/player-kicked-notification.dto';
import { LobbyPlayersChangedEventDto } from '@common/dto/session/events/waiting-room-event.dto';
import { WaitingRoomPlayerDto } from '@common/dto/session/waiting-room-player.dto';
import { Observable, Subject } from 'rxjs';
import { LobbyStateService } from './lobby-state.service';

/**
 * Interface for room event data
 */
export interface RoomEvent<T = void> {
    type: RoomEventType;
    data?: T;
}

/**
 * Service responsible for handling room events
 * Listens to socket events and emits app-specific events
 */
@Injectable({
    providedIn: 'root',
})
export class LobbyEventsService {
    readonly roomEvents$: Observable<RoomEvent>;

    private readonly roomEventsSubject = new Subject<RoomEvent>();
    private readonly dtoMapper = inject(WaitingRoomDtoMapperService);
    private readonly participantMapper = inject(ParticipantMapperService);
    private readonly socketService = inject(WaitingRoomSocketService);
    private readonly lobbyState = inject(LobbyStateService);

    constructor() {
        this.roomEvents$ = this.roomEventsSubject.asObservable();
        this.initializeEventListeners();
    }

    /**
     * Emits a room event
     * @param type The type of event
     * @param data Optional data to include with the event
     */
    emitRoomEvent<T>(type: RoomEventType, data?: T): void {
        this.roomEventsSubject.next({ type, data: data as void });
    }

    /**
     * Initializes event listeners for socket events
     */
    private initializeEventListeners(): void {
        this.socketService.onPlayersChanged().subscribe(this.handlePlayersChangedEvent.bind(this));
        this.socketService.onPlayerLeftNotification().subscribe(this.handlePlayerLeftEvent.bind(this));
        this.socketService.onAdminLeftNotification().subscribe(this.handleAdminLeftEvent.bind(this));
        this.socketService.onPlayerKickedNotification().subscribe(this.handlePlayerKickedEvent.bind(this));
    }

    /**
     * Handles a players changed event
     * @param event The event data
     */
    private handlePlayersChangedEvent(event: LobbyPlayersChangedEventDto): void {
        if (!event.participants?.length) return;

        const currentId = this.lobbyState.currentPlayerId();
        if (!currentId) return;

        const participantDtos = this.dtoMapper.convertLobbyEventToParticipants(event);
        const players = this.participantMapper.mapParticipantsList(participantDtos, currentId);
        this.lobbyState.updatePlayers(players);
    }

    /**
     * Handles a player left event
     * @param event The event data
     */
    private handlePlayerLeftEvent(event: AdminLeftNotificationDto): void {
        const currentId = this.lobbyState.currentPlayerId();
        if (!currentId) return;

        if ('playerId' in event && event.playerId === currentId) {
            this.lobbyState.resetRoomState();
            this.emitRoomEvent(RoomEventType.PlayerLeft);
            return;
        }

        if ('players' in event && Array.isArray(event.players)) {
            this.updatePlayersFromEvent(event.players);
        }
    }

    /**
     * Handles an admin left event
     */
    private handleAdminLeftEvent(): void {
        this.lobbyState.resetRoomState();
        this.emitRoomEvent(RoomEventType.AdminLeft);
    }

    /**
     * Handles a player kicked event
     * @param event The event data
     */
    private handlePlayerKickedEvent(event: PlayerKickedNotificationDto): void {
        const currentId = this.lobbyState.currentPlayerId();
        const hostId = this.lobbyState.hostId();
        if (!currentId || !hostId) return;

        if (event.playerId === currentId) {
            this.lobbyState.resetRoomState();
            this.emitRoomEvent(RoomEventType.PlayerKicked);
            return;
        }

        if (hostId === event.playerId) {
            this.lobbyState.resetRoomState();
            this.emitRoomEvent(RoomEventType.RoomClosed);
            return;
        }

        if (event.players && Array.isArray(event.players)) {
            this.updatePlayersFromEvent(event.players);
        }
    }

    /**
     * Updates the players from waiting room DTOs received in events
     * @param players The player DTOs received from server events
     */
    private updatePlayersFromEvent(players: WaitingRoomPlayerDto[]): void {
        const currentId = this.lobbyState.currentPlayerId();
        if (!currentId) return;

        const participantDtos = this.dtoMapper.convertWaitingRoomPlayersToParticipants(players);
        const updatedPlayers = this.participantMapper.mapParticipantsList(participantDtos, currentId);
        this.lobbyState.updatePlayers(updatedPlayers);
    }
}
