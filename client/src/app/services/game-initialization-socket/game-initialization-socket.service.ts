import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';

import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameInitializationResponseDto, GameSocketEvent } from '@common/dtos/game-event.dto';

@Injectable({
    providedIn: 'root',
})
export class GameInitializationSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();
    private readonly gameInitialization$ = new BehaviorSubject<GameInitializationResponseDto | null>(null);

    constructor(private readonly socketClient: SocketClientService) {
        this.socketClient.connect();
        this.setupListener();
    }

    onGameInitialized(): Observable<GameInitializationResponseDto> {
        return this.gameInitialization$.pipe(
            filter((data): data is GameInitializationResponseDto => data !== null),
            takeUntil(this.destroy$),
        );
    }

    reset(): void {
        this.gameInitialization$.next(null);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private setupListener(): void {
        this.socketClient.on(GameSocketEvent.InitializeResponse, (data: GameInitializationResponseDto) => {
            if (data?.success && data.liveSession && data.sessionId) {
                this.socketClient.joinRoom(data.sessionId);
                this.gameInitialization$.next(data);
            }
        });
    }
}
