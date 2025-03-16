import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import {
    AdminChangedEventDto,
    CurrentPlayerChangedEventDto,
    GameEndedEventDto,
    GameSocketEvent,
    GameStateSocketEvent,
    NextPlayerChangedEventDto,
} from '@common/dto/game-event.dto';

import { SocketClientService } from './socket-client.service';

@Injectable({
    providedIn: 'root',
})
export class GameStateSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    onCurrentPlayerChanged(): Observable<CurrentPlayerChangedEventDto> {
        return new Observable<CurrentPlayerChangedEventDto>((observer) => {
            this.socketClient.on(GameSocketEvent.CurrentPlayerChanged, (data: CurrentPlayerChangedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onNextPlayerChanged(): Observable<NextPlayerChangedEventDto> {
        return new Observable<NextPlayerChangedEventDto>((observer) => {
            this.socketClient.on(GameSocketEvent.NextPlayerChanged, (data: NextPlayerChangedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onGameEnded(): Observable<GameEndedEventDto> {
        return new Observable<GameEndedEventDto>((observer) => {
            this.socketClient.on(GameSocketEvent.GameEnded, (data: GameEndedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onAdminRoleTransferred(): Observable<AdminChangedEventDto> {
        return new Observable<AdminChangedEventDto>((observer) => {
            this.socketClient.on(GameStateSocketEvent.AdminRoleTransferred, (data: AdminChangedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
