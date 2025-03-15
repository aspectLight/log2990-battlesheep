import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { TimerUpdateEventDto } from '@common/dto/live-session/events/timer.event.dto';
import { TimerEvent } from '@common/dto/live-session/timer.event-type';

import { SocketClientService } from './socket-client.service';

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
