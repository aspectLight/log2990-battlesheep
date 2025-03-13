import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AdminLeftNotificationDto } from '@common/dto/session/events/admin-left-notification.dto';
import { GameStartedNotificationDto } from '@common/dto/session/events/game-started-notification.dto';
import { PlayerKickedNotificationDto } from '@common/dto/session/events/player-kicked-notification.dto';
import { AvailableCharacterEventDto, LobbyPlayersChangedEventDto } from '@common/dto/session/events/waiting-room-event.dto';
import { CompleteCharacterCreationRequestDto } from '@common/dto/session/requests/complete-character-creation.request';
import { CreateRoomRequestDto } from '@common/dto/session/requests/create-room.request';
import { JoinRoomRequestDto } from '@common/dto/session/requests/join-room.request';
import { KickPlayerRequestDto } from '@common/dto/session/requests/kick-player.request';
import { PlayerKickedResponse } from '@common/dto/session/responses/player-kicked.response';
import { RoomCreatedResponse } from '@common/dto/session/responses/room-created.response';
import { RoomJoinedResponse } from '@common/dto/session/responses/room-joined.response';
import { StartLiveSessionResponse } from '@common/dto/session/responses/start-live-session.response';
import { WaitingRoomEvent, WaitingRoomEventMap } from '@common/dto/session/waiting-room.event-type';

import { StartLiveSessionRequestDto } from '@common/dto';
import { LeaveRoomRequestDto } from '@common/dto/live-session/requests/leave-room.request.dto';
import { SocketClientService } from './socket-client.service';

@Injectable({
    providedIn: 'root',
})
export class WaitingRoomSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    createRoom(request: CreateRoomRequestDto): Observable<RoomCreatedResponse> {
        return this.socketClient.sendObservable(WaitingRoomEvent.CreateRoom, request, this.destroy$);
    }

    joinRoom(request: JoinRoomRequestDto): Observable<RoomJoinedResponse> {
        return this.socketClient.sendObservable(WaitingRoomEvent.JoinRoom, request, this.destroy$);
    }

    leaveRoom(request: LeaveRoomRequestDto): void {
        this.socketClient.send(WaitingRoomEvent.LeaveRoom, request);
    }

    kickPlayer(request: KickPlayerRequestDto): Observable<PlayerKickedResponse> {
        return this.socketClient.sendObservable(WaitingRoomEvent.KickPlayer, request, this.destroy$);
    }

    completeCharacterCreation(request: CompleteCharacterCreationRequestDto): Observable<RoomJoinedResponse> {
        return this.socketClient.sendObservable(WaitingRoomEvent.CompleteCharacterCreation, request, this.destroy$);
    }

    startLiveSession(roomId: string): Observable<StartLiveSessionResponse> {
        const request: StartLiveSessionRequestDto = { roomId };
        return this.socketClient.sendObservable(WaitingRoomEvent.StartLiveSession, request, this.destroy$);
    }

    onAvailableCharactersChanged(): Observable<AvailableCharacterEventDto> {
        return new Observable<AvailableCharacterEventDto>((observer) => {
            this.socketClient.on(
                WaitingRoomEvent.AvailableCharactersChanged,
                (data: WaitingRoomEventMap[typeof WaitingRoomEvent.AvailableCharactersChanged]) => {
                    observer.next(data);
                },
            );

            return () => {
                this.socketClient.disconnect();
            };
        }).pipe(takeUntil(this.destroy$));
    }

    onPlayersChanged(): Observable<LobbyPlayersChangedEventDto> {
        return new Observable<LobbyPlayersChangedEventDto>((observer) => {
            this.socketClient.on(WaitingRoomEvent.PlayersChanged, (data: WaitingRoomEventMap[typeof WaitingRoomEvent.PlayersChanged]) => {
                observer.next(data);
            });

            return () => {
                this.socketClient.disconnect();
            };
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

            return () => {
                this.socketClient.disconnect();
            };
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

            return () => {
                this.socketClient.disconnect();
            };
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

            return () => {
                this.socketClient.disconnect();
            };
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

            return () => {
                this.socketClient.disconnect();
            };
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
