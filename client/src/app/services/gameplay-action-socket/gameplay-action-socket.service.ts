import { Injectable, OnDestroy, inject } from '@angular/core';
import { GameplayAction, PerformActionRequest } from '@app/interfaces/action/gameplay-action.interface';
import { GameplayActionMapperService } from '@app/services/gameplay-action-mapper/gameplay-action-mapper.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameplayActionSocketEvent } from '@common/dtos/gameplay-action.dto';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class GameplayActionSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();
    private readonly socketClient = inject(SocketClientService);
    private readonly mapper = inject(GameplayActionMapperService);

    performAction(request: PerformActionRequest): void {
        const payload = this.mapper.mapPerformActionRequestToDto(request);
        this.socketClient.send(GameplayActionSocketEvent.PerformAction, payload);
    }

    requestAvailableActions(channelId: string): void {
        this.socketClient.send(GameplayActionSocketEvent.RequestAvailableActions, { channelId });
    }

    getAvailableActionsUpdates(): Observable<GameplayAction[]> {
        return new Observable<GameplayAction[]>((observer) => {
            this.socketClient.on(GameplayActionSocketEvent.AvailableActionsUpdated, (data) => {
                const mappedActions = this.mapper.mapAvailableActionsResponse(data);
                observer.next(mappedActions);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
