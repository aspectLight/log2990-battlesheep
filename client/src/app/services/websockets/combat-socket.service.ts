import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { CombatSocketEvent } from '@common/dto/live-session/combat.event-type';
import { CombatCompletedEventDto } from '@common/dto/live-session/events/combat.event.dto';
import { CombatInitializeRequestDto } from '@common/dto/live-session/requests/combat.request.dto';
import { CombatInitializeResponseDto, CombatResponseStatus } from '@common/dto/live-session/responses/combat.response.dto';

import { SocketClientService } from './socket-client.service';

/**
 * Service for socket communication related to combat interactions
 *
 * This service handles real-time combat events between players,
 * allowing components to initiate combat and react to combat outcomes.
 * It implements the Observer pattern through RxJS Observables.
 *
 * Responsibilities:
 * - Initiate combat between players
 * - Listen for combat completion events
 * - Handle combat responses
 */
@Injectable({
    providedIn: 'root',
})
export class CombatSocketService implements OnDestroy {
    /**
     * Subject used to signal the completion of all observables when the service is destroyed
     * Prevents memory leaks by completing any active subscriptions
     */
    private readonly destroy$ = new Subject<void>();

    /**
     * Creates an instance of the CombatSocketService
     *
     * @param socketClient - The socket client service used for WebSocket communication
     */
    constructor(private readonly socketClient: SocketClientService) {}

    /**
     * Initiate combat between two players
     *
     * This method sends a request to the server to start combat between an attacker and defender.
     * The server will process the combat and return a response with the outcome.
     *
     * @param attackerId - The ID of the player initiating the attack
     * @param defenderId - The ID of the player defending against the attack
     * @param channelId - The ID of the channel/room where the game is taking place
     * @returns Observable with the combat initialization response
     */
    initiateCombat(attackerId: string, defenderId: string, channelId: string): Observable<CombatInitializeResponseDto> {
        const payload: CombatInitializeRequestDto = {
            attackerId,
            defenderId,
            channelId,
        };

        return this.socketClient.sendObservable<typeof CombatSocketEvent.Initialize, CombatInitializeRequestDto, CombatInitializeResponseDto>(
            CombatSocketEvent.Initialize,
            payload,
            this.destroy$,
        );
    }

    /**
     * Listen for combat completion events
     *
     * This method creates an Observable that emits whenever the server sends a combat completed event.
     * Combat completion events contain information about the winner and loser of the combat.
     * Components can subscribe to these events to update the UI with combat results.
     *
     * @returns Observable that emits CombatCompletedEventDto objects when combat is completed
     */
    onCombatCompleted(): Observable<CombatCompletedEventDto> {
        return new Observable<CombatCompletedEventDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.Completed, (data: CombatCompletedEventDto) => {
                observer.next(data);
            });

            return () => {
                this.socketClient.disconnect();
            };
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Listen for combat response events
     *
     * This method creates an Observable that emits whenever the server sends a combat response event.
     * Combat response events contain information about the success or failure of a combat initialization.
     * Components can subscribe to these events to handle combat responses asynchronously.
     *
     * @returns Observable that emits CombatInitializeResponseDto objects
     */
    onCombatResponse(): Observable<CombatInitializeResponseDto> {
        return new Observable<CombatInitializeResponseDto>((observer) => {
            this.socketClient.on(CombatSocketEvent.Response, (data: CombatInitializeResponseDto) => {
                observer.next(data);
            });

            return () => {
                this.socketClient.disconnect();
            };
        }).pipe(takeUntil(this.destroy$));
    }

    /**
     * Determine if a combat response indicates success
     *
     * Utility method to check if a combat response has a SUCCESS status.
     * Can be used to simplify conditional logic when handling combat responses.
     *
     * @param response - The combat response to check
     * @returns True if the combat was successful, false otherwise
     */
    isCombatSuccessful(response: CombatInitializeResponseDto): boolean {
        return response.status === CombatResponseStatus.Success;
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
