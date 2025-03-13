import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { CurrentPlayerChangedEventDto, GameEndedEventDto, NextPlayerChangedEventDto } from '@common/dto/live-session/events/game-state.event.dto';
import { GameSocketEvent } from '@common/dto/live-session/game.event-type';

import { SocketClientService } from './socket-client.service';

/**
 * Service for socket communication related to game state changes
 *
 * Handles real-time updates for:
 * - Current player changes (whose turn it is)
 * - Next player changes (who plays next)
 * - Game ending events
 */
@Injectable({
    providedIn: 'root',
})
export class GameStateSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    /**
     * Listen for current player change events
     * Called when the active player (whose turn it is) changes
     *
     * @returns Observable that emits when the current player changes
     */
    onCurrentPlayerChanged(): Observable<CurrentPlayerChangedEventDto> {
        return new Observable<CurrentPlayerChangedEventDto>((observer) => {
            this.socketClient.on(GameSocketEvent.CurrentPlayerChanged, (data: CurrentPlayerChangedEventDto) => {
                observer.next(data);
            });

            return () => {
                this.socketClient.disconnect();
            };
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Listen for next player change events
     * Called when the next player in sequence changes
     *
     * @returns Observable that emits when the next player changes
     */
    onNextPlayerChanged(): Observable<NextPlayerChangedEventDto> {
        return new Observable<NextPlayerChangedEventDto>((observer) => {
            this.socketClient.on(GameSocketEvent.NextPlayerChanged, (data: NextPlayerChangedEventDto) => {
                observer.next(data);
            });

            return () => {
                this.socketClient.disconnect();
            };
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Listen for game ended events
     * Called when the game concludes for any reason
     *
     * @returns Observable that emits when the game ends
     */
    onGameEnded(): Observable<GameEndedEventDto> {
        return new Observable<GameEndedEventDto>((observer) => {
            this.socketClient.on(GameSocketEvent.GameEnded, (data: GameEndedEventDto) => {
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
