import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { BoardUpdatedEventDto } from '@common/dto/live-session/events/world-grid.event.dto';
import { WorldGridEvent } from '@common/dto/live-session/world.event-type';

import { SocketClientService } from './socket-client.service';

/**
 * Service for socket communication related to game world grid updates
 *
 * This service handles real-time updates to the game board/grid,
 * allowing components to react to changes in the game world state.
 * It implements the Observer pattern through RxJS Observables.
 *
 * Responsibilities:
 * - Listen for board/grid updates from the server
 * - Expose board updates as Observable streams
 */
@Injectable({
    providedIn: 'root',
})
export class WorldGridSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    /**
     * Listen for updates to the game board/grid
     * The Observable automatically cleans up when the service is destroyed via the destroy$ Subject.
     *
     * @returns Observable that emits BoardUpdatedEventDto objects when the game board changes
     */
    onBoardUpdated(): Observable<BoardUpdatedEventDto> {
        return new Observable<BoardUpdatedEventDto>((observer) => {
            this.socketClient.on(WorldGridEvent.GridUpdated, (data: BoardUpdatedEventDto) => {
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
