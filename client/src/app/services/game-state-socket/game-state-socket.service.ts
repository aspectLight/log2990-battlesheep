import { inject, Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { CurrentPlayerChangedEventDto, GameEndedEventDto, GameSocketEvent, NextPlayerChangedEventDto } from '@common/dtos/game-event.dto';

@Injectable({
    providedIn: 'root',
})
export class GameStateSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();
    private readonly socketClient = inject(SocketClientService);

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

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
