// import { inject, Injectable, OnDestroy, signal, WritableSignal } from '@angular/core';
// import { Position } from '@app/interfaces/position.interface';
// import { Player } from '@app/interfaces/sprint2';

// import { catchError, Observable, of, Subject, takeUntil } from 'rxjs';

// // Define constants for state management
// const INITIAL_STATE = {
//     players: [] as Player[],
//     currentPlayer: undefined as Player | undefined,
//     dirtyPositions: new Set<Position>(),
// };

// @Injectable({
//     providedIn: 'root',
// })
// export class GamePlayerService implements OnDestroy {
//     readonly dirtyPositions: WritableSignal<Set<Position>> = signal<Set<Position>>(INITIAL_STATE.dirtyPositions);
//     readonly isMyTurn: WritableSignal<boolean> = signal<boolean>(false);

//     private readonly currentPlayer = signal<Player | undefined>(INITIAL_STATE.currentPlayer);
//     private readonly players = signal<Player[]>(INITIAL_STATE.players);
//     private readonly destroy$ = new Subject<void>();
//     private readonly playerGateway = inject(PlayerGateway);

//     constructor() {
//         this.initializePlayerSubscriptions();
//         // Set up a subscription to track if it's the player's turn
//         this.playerGateway.isMyTurn$.pipe(takeUntil(this.destroy$)).subscribe((isMyTurn) => {
//             this.isMyTurn.set(isMyTurn);
//         });
//     }

//     ngOnDestroy(): void {
//         this.destroy$.next();
//         this.destroy$.complete();
//     }

//     updatePosition(player: Player, newPosition: Position): Observable<PlayerMoveResultDto> {
//         if (!player || !this.isMyTurn()) {
//             return of({ success: false });
//         }

//         this.markPositionAsDirty(player.position);

//         return this.playerGateway.move(newPosition).pipe(catchError(() => of({ success: false })));
//     }

//     /**
//      * Updates player position locally without making server requests
//      * Used for position animation during movement
//      */
//     updateLocalPosition(newPosition: Position): void {
//         const currentPlayer = this.getCurrentPlayer();
//         if (!currentPlayer) return;

//         this.markPositionAsDirty(currentPlayer.position);

//         // Clone the players array and update the current player's position
//         const updatedPlayers = this.players().map((player) => {
//             if (player.id === currentPlayer.id) {
//                 return { ...player, position: { ...newPosition } };
//             }
//             return player;
//         });

//         // Update the players signal with the new array
//         this.players.set(updatedPlayers);

//         // Update the current player with the new position
//         this.currentPlayer.set({ ...currentPlayer, position: { ...newPosition } });
//     }

//     endTurn(): Observable<boolean> {
//         return this.playerGateway.endTurn().pipe(catchError(() => of(false)));
//     }

//     abandonGame(): Observable<boolean> {
//         return this.playerGateway.abandonGame().pipe(catchError(() => of(false)));
//     }

//     getPlayers(): Player[] {
//         return this.players();
//     }

//     getCurrentPlayer(): Player | undefined {
//         return this.currentPlayer();
//     }

//     getCurrentPlayerId(): string | undefined {
//         return this.currentPlayer()?.id;
//     }

//     getPlayerAtPosition(position: Position): Player | undefined {
//         return this.players().find((player) => this.isSamePosition(player.position, position));
//     }

//     isCurrentPlayersTurn(): boolean {
//         return this.isMyTurn();
//     }

//     private isSamePosition(position1: Position, position2: Position): boolean {
//         return position1.row === position2.row && position1.col === position2.col;
//     }

//     private markPositionAsDirty(position: Position): void {
//         this.dirtyPositions.update((currentPositions) => {
//             const newPositions = new Set(currentPositions);
//             newPositions.add(position);
//             return newPositions;
//         });
//     }

//     private initializePlayerSubscriptions(): void {
//         this.setupPlayersSubscription();
//         this.setupCurrentPlayerSubscription();
//     }

//     private setupPlayersSubscription(): void {
//         this.playerGateway.players$
//             .pipe(
//                 takeUntil(this.destroy$),
//                 catchError(() => of([])),
//             )
//             .subscribe((playerDtos: PlayerDto[]) => {
//                 this.updatePlayersFromDtos(playerDtos);
//             });
//     }

//     private setupCurrentPlayerSubscription(): void {
//         this.playerGateway.currentPlayer$
//             .pipe(
//                 takeUntil(this.destroy$),
//                 catchError(() => of(undefined)),
//             )
//             .subscribe((playerDto: PlayerDto | undefined) => {
//                 this.updateCurrentPlayerFromDto(playerDto);
//             });
//     }

//     private updatePlayersFromDtos(playerDtos: PlayerDto[]): void {
//         this.players.set(playerDtos.map(PlayerMapper.toPlayer));
//     }

//     private updateCurrentPlayerFromDto(playerDto: PlayerDto | undefined): void {
//         this.currentPlayer.set(playerDto ? PlayerMapper.toPlayer(playerDto) : undefined);
//     }
// }
