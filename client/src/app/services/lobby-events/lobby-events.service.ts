import { Injectable, inject } from '@angular/core';
import { RoomEventType } from '@app/enums/connection.enum';
import { RoomEvent } from '@app/interfaces/session.interface';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { ParticipantMapperService } from '@app/services/participant-mapper/participant-mapper.service';
import { WaitingRoomDtoMapperService } from '@app/services/waiting-room-dto-mapper/waiting-room-dto-mapper.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import {
    AdminLeftNotificationDto,
    LobbyPlayersChangedEventDto,
    PlayerKickedNotificationDto,
    WaitingRoomPlayerDto,
} from '@common/dtos/room-event.dto';
import { Observable, Subject } from 'rxjs';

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

    emitRoomEvent<T>(type: RoomEventType, data?: T): void {
        this.roomEventsSubject.next({ type, data: data as void });
    }

    private initializeEventListeners(): void {
        this.socketService.onPlayersChanged().subscribe(this.handlePlayersChangedEvent.bind(this));
        this.socketService.onPlayerLeftNotification().subscribe(this.handlePlayerLeftEvent.bind(this));
        this.socketService.onAdminLeftNotification().subscribe(this.handleAdminLeftEvent.bind(this));
        this.socketService.onPlayerKickedNotification().subscribe(this.handlePlayerKickedEvent.bind(this));
    }

    private handlePlayersChangedEvent(event: LobbyPlayersChangedEventDto): void {
        if (!event.participants?.length) return;

        const currentId = this.lobbyState.currentPlayerId();
        if (!currentId) return;

        const participantDtos = this.dtoMapper.convertLobbyEventToParticipants(event);
        const players = this.participantMapper.mapParticipantsList(participantDtos, currentId);
        this.lobbyState.updatePlayers(players);
    }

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

    private handleAdminLeftEvent(): void {
        this.lobbyState.resetRoomState();
        this.emitRoomEvent(RoomEventType.AdminLeft);
    }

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

    private updatePlayersFromEvent(players: WaitingRoomPlayerDto[]): void {
        const currentId = this.lobbyState.currentPlayerId();
        if (!currentId) return;

        const participantDtos = this.dtoMapper.convertWaitingRoomPlayersToParticipants(players);
        const updatedPlayers = this.participantMapper.mapParticipantsList(participantDtos, currentId);
        this.lobbyState.updatePlayers(updatedPlayers);
    }
}
