import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { TimerUpdateEventDto } from '@common/dto/live-session/events/timer.event.dto';
import { TimerEvent } from '@common/dto/live-session/timer.event-type';

import { SocketClientService } from './socket-client.service';

/**
 * Service for socket communication related to game timer updates
 *
 * This service handles real-time updates to game timers,
 * allowing components to react to time changes during gameplay.
 * It implements the Observer pattern through RxJS Observables.
 *
 * Responsibilities:
 * - Listen for timer updates from the server
 * - Expose timer changes as Observable streams
 * - Manage socket cleanup on service destruction
 */
@Injectable({
    providedIn: 'root',
})
export class TimerSocketService implements OnDestroy {
    /**
     * Subject used to signal the completion of all observables when the service is destroyed
     * Prevents memory leaks by completing any active subscriptions
     */
    private readonly destroy$ = new Subject<void>();

    /**
     * Creates an instance of the TimerSocketService
     *
     * @param socketClient - The socket client service used for WebSocket communication
     */
    constructor(private readonly socketClient: SocketClientService) {}

    /**
     * Listen for game timer updates
     *
     * This method creates an Observable that emits whenever the server sends a timer update event.
     * Timer updates include the remaining time for the current game phase or player turn.
     * Components can subscribe to these updates to display countdown timers or trigger time-based actions.
     *
     * The Observable automatically cleans up when the service is destroyed via the destroy$ Subject.
     *
     * @returns Observable that emits TimerUpdateEventDto objects when the timer value changes
     */
    onTimerUpdated(): Observable<TimerUpdateEventDto> {
        return new Observable<TimerUpdateEventDto>((observer) => {
            this.socketClient.on(TimerEvent.Updated, (data: TimerUpdateEventDto) => {
                observer.next(data);
            });

            return () => {
                this.socketClient.disconnect();
            };
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Cleanup resources when the service is destroyed
     *
     * This method is automatically called by Angular when the service is no longer needed.
     * It completes the destroy$ Subject, which triggers the completion of all dependent Observables,
     * ensuring that no memory leaks occur from lingering subscriptions.
     */
    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
