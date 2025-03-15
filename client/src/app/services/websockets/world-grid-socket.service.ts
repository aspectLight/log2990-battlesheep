import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { BoardUpdatedEventDto } from '@common/dto/live-session/events/world-grid.event.dto';
import { WorldGridEvent } from '@common/dto/live-session/world.event-type';

import { SocketClientService } from './socket-client.service';

@Injectable({
    providedIn: 'root',
})
export class WorldGridSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    onBoardUpdated(): Observable<BoardUpdatedEventDto> {
        return new Observable<BoardUpdatedEventDto>((observer) => {
            this.socketClient.on(WorldGridEvent.GridUpdated, (data: BoardUpdatedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
