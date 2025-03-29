import { Injectable, OnDestroy } from '@angular/core';
import { CombatAction } from '@app/interfaces/combat';
import { SocketClientService } from '@app/services/socket-client.service';
import {
    CombatActionRequestDto,
    CombatActionResponseDto,
    CombatCompletedEventDto,
    CombatInitializedEventDto,
    CombatResponseStatus,
    CombatSocketEvent,
    CombatTurnEventDto,
} from '@common/dtos/combat-event.dto';
import { Observable, Subject, of } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class CombatSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    performCombatAction(action: CombatAction, playerId: string, channelId: string): Observable<CombatActionResponseDto> {
        if (!playerId || !channelId) {
            return of({ status: CombatResponseStatus.ServerError });
        }

        const payload: CombatActionRequestDto = {
            channelId,
            playerId,
            action,
        };

        return this.socketClient.sendObservable<typeof CombatSocketEvent.Action, CombatActionRequestDto, CombatActionResponseDto>(
            CombatSocketEvent.Action,
            payload,
            this.destroy$,
        );
    }

    onCombatInitialized(): Observable<CombatInitializedEventDto> {
        return new Observable<CombatInitializedEventDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.Initialized, (data) => {
                // eslint-disable-next-line no-console
                console.log('Combat initialized', data);
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onCombatTurn(): Observable<CombatTurnEventDto> {
        return new Observable<CombatTurnEventDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.Turn, (data) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onCombatActionResult(): Observable<CombatActionResponseDto> {
        return new Observable<CombatActionResponseDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.ActionCompleted, (data) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onCombatCompleted(): Observable<CombatCompletedEventDto> {
        return new Observable<CombatCompletedEventDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.Completed, (data) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    getSocketId$(): Observable<string | null> {
        return this.socketClient.getSocketId$();
    }

    isCombatSuccessful(response: { status: CombatResponseStatus }): boolean {
        return response.status === CombatResponseStatus.Success;
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
