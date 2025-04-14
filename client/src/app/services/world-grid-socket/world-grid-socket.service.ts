import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject, share } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { BoardUpdatedEventDto, WorldGridEvent } from '@common/dtos/board-event.dto';

@Injectable({
    providedIn: 'root',
})
export class WorldGridSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();
    private boardUpdated$: Observable<BoardUpdatedEventDto> | null = null;

    constructor(private readonly socketClient: SocketClientService) {}

    onBoardUpdated(): Observable<BoardUpdatedEventDto> {
        if (!this.boardUpdated$) {
            this.boardUpdated$ = new Observable<BoardUpdatedEventDto>((observer) => {
                this.socketClient.on(WorldGridEvent.GridUpdated, (data: BoardUpdatedEventDto) => {
                    observer.next(data);
                });
            }).pipe(share(), takeUntil(this.destroy$));
        }
        return this.boardUpdated$;
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
