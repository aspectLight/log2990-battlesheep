import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { TimerEvent, TimerUpdateEventDto } from '@common/dtos/time-event.dto';

@Injectable({
    providedIn: 'root',
})
export class TimerSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    onTimerUpdated(): Observable<TimerUpdateEventDto> {
        return new Observable<TimerUpdateEventDto>((observer) => {
            this.socketClient.on(TimerEvent.Updated, (data: TimerUpdateEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
