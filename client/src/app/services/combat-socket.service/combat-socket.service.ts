import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import {
    CombatCompletedEventDto,
    CombatInitializeRequestDto,
    CombatInitializeResponseDto,
    CombatResponseStatus,
    CombatSocketEvent,
} from '@common/dtos/combat-event.dto';

@Injectable({
    providedIn: 'root',
})
export class CombatSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    initiateCombat(defenderId: string, channelId: string): Observable<CombatInitializeResponseDto> {
        const payload: CombatInitializeRequestDto = {
            defenderId,
            channelId,
        };

        return this.socketClient.sendObservable<typeof CombatSocketEvent.Initialize, CombatInitializeRequestDto, CombatInitializeResponseDto>(
            CombatSocketEvent.Initialize,
            payload,
            this.destroy$,
        );
    }

    onCombatCompleted(): Observable<CombatCompletedEventDto> {
        return new Observable<CombatCompletedEventDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.Completed, (data: CombatCompletedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onCombatResponse(): Observable<CombatInitializeResponseDto> {
        return new Observable<CombatInitializeResponseDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.Response, (data: CombatInitializeResponseDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    isCombatSuccessful(response: CombatInitializeResponseDto): boolean {
        return response.status === CombatResponseStatus.Success;
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
