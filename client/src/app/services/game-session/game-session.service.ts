import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { switchMap, takeUntil, tap } from 'rxjs/operators';

import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { GameInitializationResponseDto } from '@common/dtos/game-event.dto';
import { GameStartedNotificationDto, StartLiveSessionResponseDto } from '@common/dtos/room-event.dto';

@Injectable({
    providedIn: 'root',
})
export class GameSessionService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(
        private readonly waitingRoomService: WaitingRoomSocketService,
        private readonly socketClient: SocketClientService,
        private readonly gameInitializationService: GameInitializationSocketService,
    ) {}

    startGameSession(roomId: string): Observable<StartLiveSessionResponseDto> {
        return this.waitingRoomService.startLiveSession(roomId);
    }

    onGameSessionStarted(): Observable<GameStartedNotificationDto> {
        return this.waitingRoomService.onGameStarted();
    }

    onGameInitialized(): Observable<GameInitializationResponseDto> {
        return this.gameInitializationService.onGameInitialized();
    }

    startAndWaitForInitialization(roomId: string, playerId: string): Observable<GameInitializationResponseDto> {
        return this.startGameSession(roomId).pipe(
            takeUntil(this.destroy$),

            switchMap((response) => {
                if (!response.success) {
                    throw new Error(`Failed to start game: ${response.reason}`);
                }

                return this.waitingRoomService.onGameStarted();
            }),

            tap((notification) => {
                this.socketClient.registerPlayerWithRoom(notification.roomId, playerId);
            }),

            switchMap(() => {
                return this.onGameInitialized();
            }),
        );
    }

    listenForGameSession(playerId: string): Observable<GameInitializationResponseDto> {
        return this.waitingRoomService.onGameStarted().pipe(
            takeUntil(this.destroy$),
            tap((notification) => {
                this.socketClient.registerPlayerWithRoom(notification.roomId, playerId);
            }),

            switchMap(() => {
                return this.onGameInitialized();
            }),
        );
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
