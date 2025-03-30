import { Injectable, OnDestroy } from '@angular/core';
import { CombatAction } from '@app/interfaces/combat';
import { SocketClientService } from '@app/services/socket-client.service';
import {
    CombatActionCompletedEventDto,
    CombatActionRequestDto,
    CombatCompletedEventDto,
    CombatInitializedEventDto,
    CombatSocketEvent,
    CombatTimerUpdateDto,
    CombatTurnEventDto,
} from '@common/dtos/combat-event.dto';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class CombatSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    performCombatAction(action: CombatAction, playerId: string, channelId: string): void {
        if (!playerId || !channelId) {
            return;
        }

        const payload: CombatActionRequestDto = {
            channelId,
            playerId,
            action,
        };

        this.socketClient.send(CombatSocketEvent.Action, payload);
    }

    onCombatInitialized(): Observable<CombatInitializedEventDto> {
        return new Observable<CombatInitializedEventDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.Initialized, (data: CombatInitializedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onCombatTurn(): Observable<CombatTurnEventDto> {
        return new Observable<CombatTurnEventDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.Turn, (data: CombatTurnEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onCombatActionCompleted(): Observable<CombatActionCompletedEventDto> {
        return new Observable<CombatActionCompletedEventDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.ActionCompleted, (data: CombatActionCompletedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onCombatCompleted(): Observable<CombatCompletedEventDto> {
        return new Observable<CombatCompletedEventDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.Completed, (data: CombatCompletedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onCombatTimerUpdate(): Observable<CombatTimerUpdateDto> {
        return new Observable<CombatTimerUpdateDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.TimerUpdate, (data: CombatTimerUpdateDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    getSocketId$(): Observable<string | null> {
        return this.socketClient.getSocketId$();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
