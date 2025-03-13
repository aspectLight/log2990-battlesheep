// import { computed, effect, inject, Injectable, signal, Signal, WritableSignal } from '@angular/core';
// import { BoardState } from '@app/interfaces/board.interface';
// import { Position } from '@app/interfaces/position.interface';
// import { GameState, Player, PlayerState } from '@app/interfaces/sprint2';
// import { map, Observable } from 'rxjs';

// // Animation configuration
// const MOVEMENT_ANIMATION_DELAY_MS = 150;

// @Injectable({
//     providedIn: 'root',
// })
// export class GameService {
//     readonly gameState: WritableSignal<GameState>;
//     readonly players: Signal<Player[]>;
//     readonly currentPlayer: Signal<Player | undefined>;
//     readonly board: WritableSignal<BoardState | undefined>;
//     readonly currentMovementPath: WritableSignal<Position[]>;
//     readonly playerState: WritableSignal<PlayerState>;
//     readonly isLocked: Signal<boolean>;
//     readonly availablePositions: WritableSignal<Position[]>;
//     readonly currentAnimationPosition: WritableSignal<Position | undefined>;
//     readonly isMyTurn: Signal<boolean>;

//     private readonly gamePlayerService = inject(GamePlayerService);
//     private readonly boardStateService = inject(BoardStateService);
//     private readonly playerGateway = inject(PlayerGateway);
//     private animationTimeoutId: number | null = null;

//     constructor() {
//         this.gameState = signal<GameState>({
//             players: [],
//             currentPlayerId: undefined,
//             board: undefined,
//         });

//         this.players = computed(() => this.gamePlayerService.getPlayers());
//         this.currentPlayer = computed(() => this.gamePlayerService.getCurrentPlayer());
//         this.board = signal<BoardState | undefined>(undefined);
//         this.currentMovementPath = signal<Position[]>([]);
//         this.availablePositions = signal<Position[]>([]);
//         this.currentAnimationPosition = signal<Position | undefined>(undefined);
//         this.playerState = signal<PlayerState>(PlayerState.IDLE);
//         this.isLocked = computed(() => this.playerState() === PlayerState.MOVING);
//         this.isMyTurn = computed(() => this.isCurrentPlayersTurn());

//         this.setupEffects();
//     }

//     getAllPlayerPositions(): Player[] {
//         const players = this.players();
//         const currentPlayerId = this.gameState().currentPlayerId;

//         return players.map((player) => ({
//             ...player,
//             isCurrentPlayer: player.id === currentPlayerId,
//         }));
//     }

//     updatePlayerPosition(newPosition: Position): void {
//         const currentPlayer = this.currentPlayer();
//         if (!currentPlayer) return;

//         if (!this.gamePlayerService.isCurrentPlayersTurn()) {
//             return;
//         }

//         this.gamePlayerService.updatePosition(currentPlayer, newPosition);
//     }

//     updateLocalPlayerPosition(newPosition: Position): void {
//         const currentPlayer = this.currentPlayer();
//         if (!currentPlayer) return;

//         this.currentAnimationPosition.set(newPosition);
//     }

//     movePlayer(position: Position): Observable<{ success: boolean; path: Position[] }> {
//         if (!this.isPositionAvailable(position)) {
//             return new Observable((subscriber) => {
//                 subscriber.next({ success: false, path: [] });
//                 subscriber.complete();
//             });
//         }

//         this.playerState.set(PlayerState.MOVING);
//         const positionDto = positionToDto(position);

//         return this.playerGateway.move(positionDto).pipe(
//             map((result: PlayerMoveResultDto) => {
//                 if (result.success) {
//                     // Update movement path if returned
//                     const path = result.path ? result.path.map(dtoToPosition) : [];
//                     this.currentMovementPath.set(path);

//                     // Start animation for the path
//                     if (path.length > 0) {
//                         this.animateMovementPath(path);
//                     } else {
//                         // If no path was provided, just update the position directly
//                         this.gamePlayerService.updateLocalPosition(position);
//                     }

//                     // Update available positions if returned
//                     if (result.availablePositions && result.availablePositions.length > 0) {
//                         const availablePositions = result.availablePositions.map(dtoToPosition);
//                         this.availablePositions.set(availablePositions);
//                     } else {
//                         // Request available positions after the move if not provided
//                         this.requestAvailablePositions(position);
//                     }

//                     return { success: true, path };
//                 }

//                 this.playerState.set(PlayerState.IDLE);
//                 return { success: false, path: [] };
//             }),
//         );
//     }

//     /**
//      * Request available positions from the server
//      * @param position The current position to calculate moves from
//      */
//     requestAvailablePositions(position: Position): void {
//         const positionDto = positionToDto(position);
//         this.playerGateway.getAvailablePositions(positionDto).subscribe({
//             next: (positions) => {
//                 const mappedPositions = positions.map(dtoToPosition);
//                 this.availablePositions.set(mappedPositions);
//             },
//             error: (err) => {
//                 throw new Error(`Failed to get available positions: ${err}`);
//             },
//         });
//     }

//     /**
//      * Check if a position is in the list of available positions
//      * @param position The position to check
//      * @returns True if the position is available
//      */
//     isPositionAvailable(position: Position): boolean {
//         return this.availablePositions().some(
//             (availablePosition) => availablePosition.row === position.row && availablePosition.col === position.col,
//         );
//     }

//     /**
//      * Get the current visible position of the player
//      * (either the animation position or the actual position)
//      */
//     getVisiblePlayerPosition(): Position | undefined {
//         // During animation, use the animation position
//         const animationPosition = this.currentAnimationPosition();
//         if (animationPosition) {
//             return animationPosition;
//         }

//         // Otherwise use the player's actual position
//         const currentPlayer = this.currentPlayer();
//         return currentPlayer?.position;
//     }

//     /**
//      * Clear the current movement path
//      */
//     clearMovementPath(): void {
//         this.currentMovementPath.set([]);
//     }

//     /**
//      * Cancel any ongoing movement animation
//      */
//     cancelMovementAnimation(): void {
//         if (this.animationTimeoutId !== null) {
//             window.clearTimeout(this.animationTimeoutId);
//             this.animationTimeoutId = null;
//             this.playerState.set(PlayerState.IDLE);
//         }
//     }

//     endTurn(): void {
//         this.gamePlayerService.endTurn();
//     }

//     abandonGame(): void {
//         this.gamePlayerService.abandonGame();
//     }

//     /**
//      * Check if it's the current player's turn
//      * @returns True if it's the current player's turn
//      */
//     isCurrentPlayersTurn(): boolean {
//         return this.gamePlayerService.isCurrentPlayersTurn();
//     }

//     /**
//      * Animate the player movement along the path
//      * @param path Array of positions to animate through
//      */
//     private animateMovementPath(path: Position[]): void {
//         if (path.length === 0) {
//             this.playerState.set(PlayerState.IDLE);
//             return;
//         }

//         // Cancel any existing animation
//         if (this.animationTimeoutId !== null) {
//             window.clearTimeout(this.animationTimeoutId);
//             this.animationTimeoutId = null;
//         }

//         let currentIndex = 0;

//         const animateStep = () => {
//             if (currentIndex < path.length) {
//                 // Update to the next position in the path
//                 this.updateLocalPlayerPosition(path[currentIndex]);
//                 currentIndex++;

//                 // Schedule the next step
//                 this.animationTimeoutId = window.setTimeout(() => {
//                     animateStep();
//                 }, MOVEMENT_ANIMATION_DELAY_MS);
//             } else {
//                 // Animation complete - reset the state
//                 this.animationTimeoutId = null;
//                 this.playerState.set(PlayerState.IDLE);

//                 // Update the final position in the game model
//                 const finalPosition = path[path.length - 1];
//                 this.gamePlayerService.updateLocalPosition(finalPosition);
//                 this.currentAnimationPosition.set(undefined);
//             }
//         };

//         // Start the animation
//         animateStep();
//     }

//     private setupEffects(): void {
//         // Setup effect to monitor for player turn changes
//         effect(() => {
//             const isCurrentPlayersTurn = this.gamePlayerService.isCurrentPlayersTurn();
//             const currentPlayer = this.currentPlayer();

//             if (isCurrentPlayersTurn && currentPlayer) {
//                 // Request available positions when it's the player's turn
//                 const currentPosition = currentPlayer.position;
//                 this.requestAvailablePositions(currentPosition);
//             } else {
//                 // Clear available positions when it's not the player's turn
//                 this.availablePositions.set([]);
//             }
//         });

//         // Setup effect to monitor board changes
//         effect(() => {
//             const boardState = this.boardStateService.state();
//             if (boardState) {
//                 this.ensureBoardRendered();
//             }
//         });
//     }

//     private async ensureBoardRendered(): Promise<void> {
//         this.board.set(this.boardStateService.getStateSnapshot());
//     }
// }
