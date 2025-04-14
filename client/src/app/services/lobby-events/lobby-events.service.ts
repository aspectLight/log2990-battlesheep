import { Injectable, inject } from '@angular/core';
import { NOTIFICATION_TEXT } from '@app/constants/notification.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { NotificationContextType } from '@app/enums/notification.enum';
import { hasPlayerId, hasPlayersList } from '@app/guards/player-event.guard';
import { RoomEvent } from '@app/interfaces/session/room.interface';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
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

const PLAYER_KICKED_NOTIFICATION = {
    title: 'Expulsé de la salle',
    message: NOTIFICATION_TEXT.removedByAdmin,
    route: ROUTES.home,
    contextType: NotificationContextType.Admin,
};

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
    private readonly notificationNavigation = inject(NotificationNavigationService);

    constructor() {
        this.roomEvents$ = this.roomEventsSubject.asObservable();
        this.initializeEventListeners();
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

        if (hasPlayerId(event) && event.playerId === currentId) {
            this.lobbyState.resetRoomState();
            return;
        }

        if (hasPlayersList(event)) {
            this.updatePlayersFromEvent(event.players);
        }
    }

    private handleAdminLeftEvent(): void {
        this.lobbyState.resetRoomState();
    }

    private handlePlayerKickedEvent(event: PlayerKickedNotificationDto): void {
        const currentId = this.lobbyState.currentPlayerId();
        const hostId = this.lobbyState.hostId();
        if (!currentId || !hostId) return;

        if (this.isCurrentPlayerKicked(event, currentId)) {
            this.handleCurrentPlayerKicked();
            return;
        }

        if (this.isHostKicked(event, hostId)) {
            this.handleHostKicked();
            return;
        }

        this.handleOtherPlayerKicked(event);
    }

    private isCurrentPlayerKicked(event: PlayerKickedNotificationDto, currentId: string): boolean {
        return hasPlayerId(event) && event.playerId === currentId;
    }

    private isHostKicked(event: PlayerKickedNotificationDto, hostId: string): boolean {
        return hostId === event.playerId;
    }

    private handleCurrentPlayerKicked(): void {
        this.lobbyState.resetRoomState();
        this.notificationNavigation.showWarningAndNavigate(
            PLAYER_KICKED_NOTIFICATION.title,
            PLAYER_KICKED_NOTIFICATION.message,
            PLAYER_KICKED_NOTIFICATION.route,
            PLAYER_KICKED_NOTIFICATION.contextType,
        );
    }

    private handleHostKicked(): void {
        this.lobbyState.resetRoomState();
    }

    private handleOtherPlayerKicked(event: PlayerKickedNotificationDto): void {
        if (hasPlayersList(event)) {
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
