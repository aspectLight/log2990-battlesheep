import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { DebugModeChangedEventDto, DebugModeEventType, DebugModeToggleRequestDto, DebugModeToggleResponseDto } from '@common/dtos/debug-event.dto';

@Injectable({
    providedIn: 'root',
})
export class DebugModeSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    toggleDebugMode(channelId: string, enabled: boolean): Observable<DebugModeToggleResponseDto> {
        const payload: DebugModeToggleRequestDto = {
            channelId,
            enabled,
        };

        return this.socketClient.sendObservable<typeof DebugModeEventType.ToggleDebugMode, DebugModeToggleRequestDto, DebugModeToggleResponseDto>(
            DebugModeEventType.ToggleDebugMode,
            payload,
            this.destroy$,
        );
    }

    onDebugModeChanged(): Observable<DebugModeChangedEventDto> {
        return new Observable<DebugModeChangedEventDto>((observer) => {
            this.socketClient.on(DebugModeEventType.DebugModeChanged, (data: DebugModeChangedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    isDebugModeEnabled(response: DebugModeToggleResponseDto): boolean {
        return response.success && response.debugModeEnabled === true;
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
