import { inject, Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { Position } from '@app/interfaces/core/coordinate.interface';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import {
    MovementCompletionDto,
    PlayerAbandonmentEventDto,
    PlayerAbandonmentRequestDto,
    PlayerAbandonmentResponseDto,
    PlayerActionsPerRoundUpdatedEventDto,
    PlayerAttributeUpdatedEventDto,
    PlayerEndTurnRequestDto,
    PlayerEndTurnResponseDto,
    PlayerInventoryChoiceRequestDto,
    PlayerInventoryChoiceResponseDto,
    PlayerInventoryFullEventDto,
    PlayerItemPickupEventDto,
    PlayerMovementRequestDto,
    PlayerMovementResponseDto,
    PlayerPositionEventDto,
    PlayerSocketEvent,
} from '@common/dtos/player-event.dto';
import { ItemType } from '@common/enums/item.enum';

@Injectable({
    providedIn: 'root',
})
export class PlayerSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();
    private readonly socketClient = inject(SocketClientService);

    abandonGame(channelId: string, playerId: string): Observable<PlayerAbandonmentResponseDto> {
        const payload: PlayerAbandonmentRequestDto = {
            channelId,
            playerId,
        };

        return this.socketClient.sendObservable<typeof PlayerSocketEvent.Abandon, PlayerAbandonmentRequestDto, PlayerAbandonmentResponseDto>(
            PlayerSocketEvent.Abandon,
            payload,
            this.destroy$,
        );
    }

    endTurn(channelId: string, playerId: string): Observable<PlayerEndTurnResponseDto> {
        const payload: PlayerEndTurnRequestDto = {
            channelId,
            playerId,
        };

        return this.socketClient.sendObservable<typeof PlayerSocketEvent.EndTurn, PlayerEndTurnRequestDto, PlayerEndTurnResponseDto>(
            PlayerSocketEvent.EndTurn,
            payload,
            this.destroy$,
        );
    }

    moveToPosition(channelId: string, destination: Position): Observable<PlayerMovementResponseDto> {
        const payload: PlayerMovementRequestDto = {
            channelId,
            destination,
        };

        return this.socketClient.sendObservable<typeof PlayerSocketEvent.MoveToPosition, PlayerMovementRequestDto, PlayerMovementResponseDto>(
            PlayerSocketEvent.MoveToPosition,
            payload,
            this.destroy$,
        );
    }

    makeInventoryChoice(
        channelId: string,
        playerId: string,
        itemToDiscard: ItemType,
        position: GridCoordinateDto,
    ): Observable<PlayerInventoryChoiceResponseDto> {
        const payload: PlayerInventoryChoiceRequestDto = {
            channelId,
            playerId,
            itemToDiscard,
            position,
        };

        return this.socketClient.sendObservable<
            typeof PlayerSocketEvent.InventoryChoice,
            PlayerInventoryChoiceRequestDto,
            PlayerInventoryChoiceResponseDto
        >(PlayerSocketEvent.InventoryChoice, payload, this.destroy$);
    }

    onPlayerAbandonmentUpdated(): Observable<PlayerAbandonmentEventDto> {
        return new Observable<PlayerAbandonmentEventDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.AbandonmentUpdated, (data: PlayerAbandonmentEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onPlayerPositionUpdated(): Observable<PlayerPositionEventDto> {
        return new Observable<PlayerPositionEventDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.PositionUpdated, (data: PlayerPositionEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onMovementComplete(): Observable<MovementCompletionDto> {
        return new Observable<MovementCompletionDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.MovementComplete, (data: MovementCompletionDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onPlayerAttributeUpdated(): Observable<PlayerAttributeUpdatedEventDto> {
        return new Observable<PlayerAttributeUpdatedEventDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.AttributeUpdated, (data: PlayerAttributeUpdatedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onActionsPerRoundChanged(): Observable<PlayerActionsPerRoundUpdatedEventDto> {
        return new Observable<PlayerActionsPerRoundUpdatedEventDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.ActionsPerRoundChanged, (data: PlayerActionsPerRoundUpdatedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onItemPickup(): Observable<PlayerItemPickupEventDto> {
        return new Observable<PlayerItemPickupEventDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.ItemPickup, (data: PlayerItemPickupEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    onInventoryFull(): Observable<PlayerInventoryFullEventDto> {
        return new Observable<PlayerInventoryFullEventDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.InventoryFull, (data: PlayerInventoryFullEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
