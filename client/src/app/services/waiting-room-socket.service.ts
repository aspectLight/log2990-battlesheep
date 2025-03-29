import { Injectable, OnDestroy } from '@angular/core';
import {
    AdminLeftNotificationDto,
    AvailableCharacterEventDto,
    AvatarClaimCountChangedDto,
    ClaimAvatarRequestDto,
    ClaimAvatarResponseDto,
    CompleteCharacterCreationRequestDto,
    CreateRoomRequestDto,
    GameStartedNotificationDto,
    JoinRoomRequestDto,
    KickPlayerRequestDto,
    LeaveRoomRequestDto,
    LobbyPlayersChangedEventDto,
    PlayerKickedNotificationDto,
    PlayerKickedResponseDto,
    RoomCreatedResponseDto,
    RoomFullEventDto,
    RoomJoinedResponseDto,
    RoomLockStatusChangedDto,
    StartLiveSessionRequestDto,
    StartLiveSessionResponseDto,
    ToggleRoomLockRequestDto,
    ToggleRoomLockResponseDto,
    WaitingRoomEvent,
    WaitingRoomEventMap,
} from '@common/dtos/room-event.dto';
import { Observable, Subject, takeUntil } from 'rxjs';
import { SocketClientService } from './socket-client.service';

@Injectable({
    providedIn: 'root',
})
export class WaitingRoomSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    createRoom(request: CreateRoomRequestDto): Observable<RoomCreatedResponseDto> {
        return this.socketClient.sendObservable(WaitingRoomEvent.CreateRoom, request, this.destroy$);
    }

    joinRoom(request: JoinRoomRequestDto): Observable<RoomJoinedResponseDto> {
        return this.socketClient.sendObservable(WaitingRoomEvent.JoinRoom, request, this.destroy$);
    }

    leaveRoom(request: LeaveRoomRequestDto): void {
        this.socketClient.send(WaitingRoomEvent.LeaveRoom, request);
    }

    kickPlayer(request: KickPlayerRequestDto): Observable<PlayerKickedResponseDto> {
        return this.socketClient.sendObservable(WaitingRoomEvent.KickPlayer, request, this.destroy$);
    }

    completeCharacterCreation(request: CompleteCharacterCreationRequestDto): Observable<RoomJoinedResponseDto> {
        return this.socketClient.sendObservable(WaitingRoomEvent.CompleteCharacterCreation, request, this.destroy$);
    }

    startLiveSession(roomId: string): Observable<StartLiveSessionResponseDto> {
        const request: StartLiveSessionRequestDto = { roomId };
        return this.socketClient.sendObservable(WaitingRoomEvent.StartLiveSession, request, this.destroy$);
    }

    lockRoom(roomId: string): Observable<ToggleRoomLockResponseDto> {
        const request: ToggleRoomLockRequestDto = { roomId };
        return this.socketClient.sendObservable(WaitingRoomEvent.LockRoom, request, this.destroy$);
    }

    unlockRoom(roomId: string): Observable<ToggleRoomLockResponseDto> {
        const request: ToggleRoomLockRequestDto = { roomId };
        return this.socketClient.sendObservable(WaitingRoomEvent.UnlockRoom, request, this.destroy$);
    }

    onAvailableCharactersChanged(): Observable<AvailableCharacterEventDto> {
        return new Observable<AvailableCharacterEventDto>((observer) => {
            this.socketClient.on(
                WaitingRoomEvent.AvailableCharactersChanged,
                (data: WaitingRoomEventMap[typeof WaitingRoomEvent.AvailableCharactersChanged]) => {
                    observer.next(data);
                },
            );
        }).pipe(takeUntil(this.destroy$));
    }

    onPlayersChanged(): Observable<LobbyPlayersChangedEventDto> {
        return new Observable<LobbyPlayersChangedEventDto>((observer) => {
            this.socketClient.on(WaitingRoomEvent.PlayersChanged, (data: WaitingRoomEventMap[typeof WaitingRoomEvent.PlayersChanged]) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onPlayerLeftNotification(): Observable<AdminLeftNotificationDto> {
        return new Observable<AdminLeftNotificationDto>((observer) => {
            this.socketClient.on(
                WaitingRoomEvent.PlayerLeftNotification,
                (data: WaitingRoomEventMap[typeof WaitingRoomEvent.PlayerLeftNotification]) => {
                    observer.next(data);
                },
            );
        }).pipe(takeUntil(this.destroy$));
    }

    onAdminLeftNotification(): Observable<AdminLeftNotificationDto> {
        return new Observable<AdminLeftNotificationDto>((observer) => {
            this.socketClient.on(
                WaitingRoomEvent.AdminLeftNotification,
                (data: WaitingRoomEventMap[typeof WaitingRoomEvent.AdminLeftNotification]) => {
                    observer.next(data);
                },
            );
        }).pipe(takeUntil(this.destroy$));
    }

    onPlayerKickedNotification(): Observable<PlayerKickedNotificationDto> {
        return new Observable<PlayerKickedNotificationDto>((observer) => {
            this.socketClient.on(
                WaitingRoomEvent.PlayerKickedNotification,
                (data: WaitingRoomEventMap[typeof WaitingRoomEvent.PlayerKickedNotification]) => {
                    observer.next(data);
                },
            );
        }).pipe(takeUntil(this.destroy$));
    }

    onRoomLockStatusChanged(): Observable<RoomLockStatusChangedDto> {
        return new Observable<RoomLockStatusChangedDto>((observer) => {
            this.socketClient.on(
                WaitingRoomEvent.RoomLockStatusChanged,
                (data: WaitingRoomEventMap[typeof WaitingRoomEvent.RoomLockStatusChanged]) => {
                    observer.next(data);
                },
            );
        }).pipe(takeUntil(this.destroy$));
    }

    onGameStarted(): Observable<GameStartedNotificationDto> {
        return new Observable<GameStartedNotificationDto>((observer) => {
            this.socketClient.on(
                WaitingRoomEvent.GameStartedNotification,
                (data: WaitingRoomEventMap[typeof WaitingRoomEvent.GameStartedNotification]) => {
                    observer.next(data);
                },
            );
        }).pipe(takeUntil(this.destroy$));
    }

    onRoomFull(): Observable<RoomFullEventDto> {
        return new Observable<RoomFullEventDto>((observer) => {
            this.socketClient.on(WaitingRoomEvent.RoomFull, (data: WaitingRoomEventMap[typeof WaitingRoomEvent.RoomFull]) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    claimAvatar(data: ClaimAvatarRequestDto): Observable<ClaimAvatarResponseDto> {
        return this.socketClient.sendObservable(WaitingRoomEvent.ClaimAvatar, data, this.destroy$);
    }

    onAvatarClaimCountChanged(): Observable<AvatarClaimCountChangedDto> {
        return new Observable<AvatarClaimCountChangedDto>((observer) => {
            this.socketClient.on(
                WaitingRoomEvent.AvatarClaimCountChanged,
                (data: WaitingRoomEventMap[typeof WaitingRoomEvent.AvatarClaimCountChanged]) => {
                    observer.next(data);
                },
            );
        }).pipe(takeUntil(this.destroy$));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    getSocketId(): string | undefined {
        return this.socketClient.getSocketId();
    }
}
