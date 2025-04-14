import { inject, Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { TimerEvent, TimerPausedEventDto, TimerResumedEventDto, TimerUpdateEventDto } from '@common/dtos/time-event.dto';

@Injectable({
    providedIn: 'root',
})
export class TimerSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();
    private readonly socketClient = inject(SocketClientService);

    onTimerUpdated(): Observable<TimerUpdateEventDto> {
        return new Observable<TimerUpdateEventDto>((observer) => {
            this.socketClient.on(TimerEvent.Updated, (data: TimerUpdateEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onTimerPaused(): Observable<TimerPausedEventDto> {
        return new Observable<TimerPausedEventDto>((observer) => {
            this.socketClient.on(TimerEvent.Paused, (data: TimerPausedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onTimerResumed(): Observable<TimerResumedEventDto> {
        return new Observable<TimerResumedEventDto>((observer) => {
            this.socketClient.on(TimerEvent.Resumed, (data: TimerResumedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
