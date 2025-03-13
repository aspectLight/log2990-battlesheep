// import { CommonModule } from '@angular/common';
// import { Component, computed, inject } from '@angular/core';
// import { MatButtonModule } from '@angular/material/button';
// import { MatIconModule } from '@angular/material/icon';
// import { MatTooltipModule } from '@angular/material/tooltip';
// import { PlayerState } from '@app/interfaces/sprint2';

// @Component({
//     selector: 'app-game-actions',
//     standalone: true,
//     imports: [CommonModule, MatButtonModule, MatTooltipModule, MatIconModule],
//     templateUrl: './game-actions.component.html',
//     styleUrl: './game-actions.component.scss',
// })
// export class GameActionsComponent {
//     readonly isMyTurn = computed(() => this.gameService.isMyTurn());
//     readonly isMoving = computed(() => this.gameService.playerState() === PlayerState.MOVING);
//     readonly currentPlayerName = computed(() => {
//         const player = this.gameService.currentPlayer();
//         return player?.name || 'Unknown Player';
//     });
//     readonly forwardTurnDisabled = computed(() => !this.isMyTurn() || this.isMoving());
//     readonly turnTooltip = computed(() => {
//         if (this.isMyTurn()) {
//             return 'End your turn and forward to the next player';
//         } else {
//             return `Waiting for ${this.currentPlayerName()} to complete their turn`;
//         }
//     });

//     private readonly gameService = inject(GameService);

//     forwardTurn(): void {
//         if (this.forwardTurnDisabled()) {
//             return;
//         }

//         this.gameService.endTurn();
//     }
// }
