import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { BoardUpdatedEventDto, WorldGridEvent } from '@common/dtos/board-event.dto';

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
