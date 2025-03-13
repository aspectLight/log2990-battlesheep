import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { PlayerAbandonmentEventDto, PlayerPositionEventDto, PlayerPossibleMovesDto } from '@common/dto/live-session/events/player.event.dto';
import { PlayerSocketEvent } from '@common/dto/live-session/player.event-type';
import { PlayerAbandonmentRequestDto, PlayerEndTurnRequestDto } from '@common/dto/live-session/requests/player-action.request.dto';
import { PlayerAbandonmentResponseDto, PlayerEndTurnResponseDto } from '@common/dto/live-session/responses/player-action.response.dto';

import { SocketClientService } from './socket-client.service';

/**
 * Service for socket communication related to player actions and states
 *
 * Handles:
 * - Player abandonment requests and updates
 * - Player position updates
 * - Turn management
 * - Possible moves updates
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
     * Listen for player abandonment state updates
     *
     * @returns Observable that emits when a player's abandonment status changes
     */
    onPlayerAbandonmentUpdated(): Observable<PlayerAbandonmentEventDto> {
        return new Observable<PlayerAbandonmentEventDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.AbandonmentUpdated, (data: PlayerAbandonmentEventDto) => {
                observer.next(data);
            });

            return () => {
                this.socketClient.disconnect();
            };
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

            return () => {
                this.socketClient.disconnect();
            };
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Listen for player possible moves updates
     *
     * @returns Observable that emits when a player's possible moves change
     */
    onPossibleMovesUpdated(): Observable<PlayerPossibleMovesDto> {
        return new Observable<PlayerPossibleMovesDto>((observer) => {
            this.socketClient.on(PlayerSocketEvent.PossibleMoves, (data: PlayerPossibleMovesDto) => {
                observer.next(data);
            });

            return () => {
                this.socketClient.disconnect();
            };
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Cleanup resources when the service is destroyed
     */
    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
