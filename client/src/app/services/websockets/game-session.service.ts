import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { switchMap, takeUntil, tap } from 'rxjs/operators';

import { GameInitializationResponseDto } from '@common/dto/live-session/responses/game-init.response.dto';
import { GameStartedNotificationDto } from '@common/dto/session/events/game-started-notification.dto';
import { StartLiveSessionResponse } from '@common/dto/session/responses/start-live-session.response';

import { GameInitializationSocketService } from './game-initialization-socket.service';
import { SocketClientService } from './socket-client.service';
import { WaitingRoomSocketService } from './waiting-room-socket.service';

/**
 * Coordinates the full game session lifecycle from waiting room to live game
 *
 * This service provides a simplified interface for managing the entire game session flow,
 * handling both waiting room and game initialization events.
 */
@Injectable({
    providedIn: 'root',
})
export class GameSessionService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();

    constructor(
        private readonly waitingRoomService: WaitingRoomSocketService,
        private readonly socketClient: SocketClientService,
        private readonly gameInitializationService: GameInitializationSocketService,
    ) {
        // eslint-disable-next-line no-console
        console.log('[GameSessionService] Service constructed with GameInitializationSocketService');
    }

    /**
     * Request to start a game session from a waiting room
     *
     * @param roomId - The ID of the waiting room to start a game from
     * @returns Observable with the server response
     */
    startGameSession(roomId: string): Observable<StartLiveSessionResponse> {
        return this.waitingRoomService.startLiveSession(roomId);
    }

    /**
     * Listen for game session start notifications
     *
     * @returns Observable that emits when a game session has started
     */
    onGameSessionStarted(): Observable<GameStartedNotificationDto> {
        return this.waitingRoomService.onGameStarted();
    }

    /**
     * Listen for game initialization events
     *
     * @returns Observable that emits when a game initialization event occurs
     */
    onGameInitialized(): Observable<GameInitializationResponseDto> {
        // eslint-disable-next-line no-console
        console.log('[GameSessionService] Getting gameInitialization$ from GameInitializationSocketService');
        return this.gameInitializationService.onGameInitialized();
    }

    /**
     * Set up a complete game session flow for a host
     *
     * This method:
     * 1. Starts a game session with the given roomId
     * 2. Waits for the game started notification
     * 3. Registers the player with the game room
     * 4. Waits for the game initialization to complete
     *
     * @param roomId - The ID of the room to start a game from
     * @param playerId - The ID of the current player
     * @returns Observable that emits the complete game session data when ready
     */
    startAndWaitForInitialization(roomId: string, playerId: string): Observable<GameInitializationResponseDto> {
        return this.startGameSession(roomId).pipe(
            takeUntil(this.destroy$),

            switchMap((response) => {
                if (!response.success) {
                    throw new Error(`Failed to start game: ${response.reason}`);
                }

                return this.waitingRoomService.onGameStarted();
            }),

            tap((notification) => {
                this.socketClient.registerPlayerWithRoom(notification.roomId, playerId);
            }),

            switchMap(() => {
                return this.onGameInitialized();
            }),
        );
    }

    /**
     * Alternative method to just listen for game events without starting them
     * Useful for players who are not the host
     *
     * @param playerId - The ID of the current player
     * @returns Observable that completes the full game session setup flow
     */
    listenForGameSession(playerId: string): Observable<GameInitializationResponseDto> {
        // eslint-disable-next-line no-console
        console.log(`[GameSessionService] Listen for game session for player: ${playerId}`);

        return this.waitingRoomService.onGameStarted().pipe(
            takeUntil(this.destroy$),
            tap((notification) => {
                // eslint-disable-next-line no-console
                console.log(`[GameSessionService] Game started notification received: ${notification.roomId}`);
                this.socketClient.registerPlayerWithRoom(notification.roomId, playerId);
            }),

            switchMap(() => {
                // eslint-disable-next-line no-console
                console.log('[GameSessionService] Registered with room, waiting for game initialization');
                return this.onGameInitialized();
            }),

            tap((initData) => {
                // eslint-disable-next-line no-console
                console.log('[GameSessionService] Game initialization received:', initData);
            }),
        );
    }

    /**
     * Cleanup resources when the service is destroyed
     */
    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
