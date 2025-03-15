import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';

import { GameSocketEvent } from '@common/dto/live-session/game.event-type';
import { GameInitializationResponseDto } from '@common/dto/live-session/responses/game-init.response.dto';

import { SocketClientService } from './socket-client.service';

/**
 * Service for socket communication related to game initialization
 *
 * This service listens for game initialization events from the server.
 * The actual initialization is triggered on the server when a game is started from the waiting room.
 */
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

    /**
     * Get an observable that emits when a game initialization event occurs
     */
    onGameInitialized(): Observable<GameInitializationResponseDto> {
        return this.gameInitialization$.pipe(
            filter((data): data is GameInitializationResponseDto => data !== null),
            takeUntil(this.destroy$),
        );
    }

    /**
     * Cleanup resources when the service is destroyed
     */
    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    /**
     * Set up the direct listener for game initialization events
     */
    private setupListener(): void {
        this.socketClient.on(GameSocketEvent.InitializeResponse, (data: GameInitializationResponseDto) => {
            if (data?.success && data.liveSession && data.sessionId) {
                this.socketClient.joinRoom(data.sessionId);
                this.gameInitialization$.next(data);
            }
        });
    }
}
