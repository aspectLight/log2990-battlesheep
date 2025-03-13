// import { Injectable, OnDestroy } from '@angular/core';
// import { Observable, Subject } from 'rxjs';
// import { filter, takeUntil } from 'rxjs/operators';
// import { SocketClientService } from './websockets/socket-client.service';

// @Injectable({
//     providedIn: 'root',
// })
// export class GameStateService implements OnDestroy {
//     private readonly destroy$ = new Subject<void>();
//     private readonly turnTransitions$ = new Subject<GameTurnTransitionEventDto>();
//     private readonly currentPlayerChanges$ = new Subject<CurrentPlayerChangedEventDto>();
//     private readonly nextPlayerChanges$ = new Subject<NextPlayerChangedEventDto>();

//     constructor(private readonly socketClient: SocketClientService) {
//         this.initialize();
//     }

//     /**
//      * Get turn transition events for a specific channel
//      *
//      * @param channelId ID of the channel to get events for
//      * @returns Observable of turn transition events
//      */
//     getTurnTransitions(channelId: string): Observable<GameTurnTransitionEventDto> {
//         return this.turnTransitions$.pipe(
//             filter((event) => event.channelId === channelId),
//             takeUntil(this.destroy$),
//         );
//     }

//     /**
//      * Get current player change events for a specific channel
//      *
//      * @param channelId ID of the channel to get events for
//      * @returns Observable of current player change events
//      */
//     getCurrentPlayerChanges(channelId: string): Observable<CurrentPlayerChangedEventDto> {
//         return this.currentPlayerChanges$.pipe(
//             filter((event) => event.channelId === channelId),
//             takeUntil(this.destroy$),
//         );
//     }

//     /**
//      * Get next player change events for a specific channel
//      *
//      * @param channelId ID of the channel to get events for
//      * @returns Observable of next player change events
//      */
//     getNextPlayerChanges(channelId: string): Observable<NextPlayerChangedEventDto> {
//         return this.nextPlayerChanges$.pipe(
//             filter((event) => event.channelId === channelId),
//             takeUntil(this.destroy$),
//         );
//     }

//     /**
//      * Clean up resources when the service is destroyed
//      */
//     ngOnDestroy(): void {
//         this.destroy$.next();
//         this.destroy$.complete();
//         this.turnTransitions$.complete();
//         this.currentPlayerChanges$.complete();
//         this.nextPlayerChanges$.complete();
//     }

//     /**
//      * Initialize event listeners
//      */
//     private initialize(): void {
//         // Listen for turn transition events using the GameSocketEvent enum
//         this.socketClient.on(GameSocketEvent.TurnTransition, (event: GameTurnTransitionEventDto) => {
//             this.turnTransitions$.next(event);
//         });

//         // Listen for current player changed events using the GameSocketEvent enum
//         this.socketClient.on(GameSocketEvent.CurrentPlayerChanged, (event: CurrentPlayerChangedEventDto) => {
//             this.currentPlayerChanges$.next(event);
//         });

//         // Listen for next player changed events using the GameSocketEvent enum
//         this.socketClient.on(GameSocketEvent.NextPlayerChanged, (event: NextPlayerChangedEventDto) => {
//             this.nextPlayerChanges$.next(event);
//         });
//     }
// }
