import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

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

    constructor(private readonly socketClient: SocketClientService) {}

    /**
     * Listen for game initialization events
     *
     * @returns Observable that emits when a game initialization event occurs
     */
    onGameInitialized(): Observable<GameInitializationResponseDto> {
        return new Observable<GameInitializationResponseDto>((observer) => {
            this.socketClient.on(GameSocketEvent.InitializeResponse, (data: GameInitializationResponseDto) => {
                observer.next(data);
            });

            return () => {
                this.socketClient.disconnect();
            };
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Cleanup resources when the service is destroyed
     */
    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
