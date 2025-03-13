// import { effect, inject, Injectable, OnDestroy } from '@angular/core';
// import { PlayerState } from '@app/interfaces/sprint2';
// import { Subject } from 'rxjs';
// import { HighlightRendererService } from './rendering/element-renderers/highlight-renderer.service';

// @Injectable({
//     providedIn: 'root',
// })
// export class PositionHighlightService implements OnDestroy {
//     private readonly destroy$ = new Subject<void>();
//     private readonly highlightRenderer = inject(HighlightRendererService);
//     private readonly gameService = inject(GameService);

//     constructor() {
//         this.setupEffects();
//     }

//     async highlightAvailablePositions(): Promise<void> {
//         const positions = this.gameService.availablePositions();
//         if (positions.length > 0) {
//             await this.highlightRenderer.update(positions);
//         }
//     }

//     async highlightMovementPath(): Promise<void> {
//         const path = this.gameService.currentMovementPath();
//         if (path.length > 0) {
//             await this.highlightRenderer.update(path);
//         }
//     }

//     async clearHighlights(): Promise<void> {
//         await this.highlightRenderer.update([]);
//     }

//     ngOnDestroy(): void {
//         this.destroy$.next();
//         this.destroy$.complete();

//         this.gameService.cancelMovementAnimation();
//     }

//     private setupEffects(): void {
//         effect(() => {
//             const availablePositions = this.gameService.availablePositions();
//             if (availablePositions.length > 0 && this.gameService.playerState() !== PlayerState.MOVING) {
//                 this.highlightAvailablePositions();
//             } else if (this.gameService.playerState() !== PlayerState.MOVING) {
//                 this.clearHighlights();
//             }
//         });

//         effect(() => {
//             const movementPath = this.gameService.currentMovementPath();
//             const playerState = this.gameService.playerState();

//             if (playerState === PlayerState.MOVING && movementPath.length > 0) {
//                 this.highlightMovementPath();
//             }
//         });
//     }
// }
