import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { Position } from '@app/interfaces/game.interface';
import { PlayerAbandonmentEventDto, PlayerAttributeUpdatedEventDto, PlayerPositionEventDto } from '@common/dto/live-session/events/player.event.dto';
import { PlayerSocketEvent } from '@common/dto/live-session/player.event-type';
import {
    PlayerAbandonmentRequestDto,
    PlayerEndTurnRequestDto,
    PlayerMovementRequestDto,
} from '@common/dto/live-session/requests/player-action.request.dto';
import {
    MovementCompletionDto,
    PlayerAbandonmentResponseDto,
    PlayerEndTurnResponseDto,
    PlayerMovementResponseDto,
} from '@common/dto/live-session/responses/player-action.response.dto';

import { SocketClientService } from './socket-client.service';

/**
 * Service for socket communication related to player actions and states
 *
 * Handles:
 * - Player abandonment requests and updates
 * - Player position updates
 * - Turn management
 * - Possible moves updates
 * - Player movement requests and completion events
 */
@Injectable({
    providedIn: 'root',
})
export class PlayerSocketService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {}

    /**
     * Send a request to abandon the game
     *
     * @param channelId - The channel/room ID where the game is taking place
     * @param playerId - The ID of the player abandoning the game
     * @returns Observable with the server response
     */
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

    /**
     * End the current player's turn
     *
     * @param channelId - The channel/room ID where the game is taking place
     * @param playerId - The ID of the player ending their turn
     * @returns Observable with the server response
     */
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

    /**
     * Request player movement to a new position
     *
     * @param channelId - The channel/room ID where the game is taking place
     * @param destination - The target position with row and column coordinates
     * @returns Observable with the server response indicating success or failure
     */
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

    /**
     * Listen for player abandonment state updates
     *
     * @returns Observable that emits when a player's abandonment status changes
     */
    onPlayerAbandonmentUpdated(): Observable<PlayerAbandonmentEventDto> {
        return new Observable<PlayerAbandonmentEventDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.AbandonmentUpdated, (data: PlayerAbandonmentEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Listen for player position updates
     *
     * @returns Observable that emits when a player's position changes
     */
    onPlayerPositionUpdated(): Observable<PlayerPositionEventDto> {
        return new Observable<PlayerPositionEventDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.PositionUpdated, (data: PlayerPositionEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Listen for movement completion events
     *
     * @returns Observable that emits when a player's movement animation is complete
     */
    onMovementComplete(): Observable<MovementCompletionDto> {
        return new Observable<MovementCompletionDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.MovementComplete, (data: MovementCompletionDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Listen for player attribute updates
     *
     * @returns Observable that emits when a player's attributes change
     */
    onPlayerAttributeUpdated(): Observable<PlayerAttributeUpdatedEventDto> {
        return new Observable<PlayerAttributeUpdatedEventDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.AttributeUpdated, (data: PlayerAttributeUpdatedEventDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }

    // /**
    //  * Listen for player possible moves updates
    //  *
    //  * @returns Observable that emits when a player's possible moves change
    //  */
    // onPossibleMovesUpdated(): Observable<PlayerPossibleMovesDto> {
    //     return new Observable<PlayerPossibleMovesDto>((observer) => {
    //         this.socketClient.on(PlayerSocketEvent.PossibleMoves, (data: PlayerPossibleMovesDto) => {
    //             observer.next(data);
    //         });

    //         return () => {
    //             this.socketClient.disconnect();
    //         };
    //     }).pipe(takeUntil(this.destroy$));
    // }

    /**
     * Cleanup resources when the service is destroyed
     */
    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
