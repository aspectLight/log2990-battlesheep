import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { MouseButton, PlayerMovementState } from '@app/enums/game.enum';
import { Position } from '@app/interfaces/game.interface';
import { Player } from '@app/interfaces/player.interface';
import { CombatSocketService } from '@app/services/combat-socket.service/combat-socket.service';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { PlayerSocketService } from '@app/services/player-socket.service/player-socket.service';
import { SelectedTileService } from '@app/services/selected-tile/selected-tile.service';
import { Subject, firstValueFrom, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameCanvasControllerService implements OnDestroy {
    readonly movementState = signal<PlayerMovementState>(PlayerMovementState.Idle);

    private channelId: string | undefined;
    private readonly destroy$ = new Subject<void>();
    private readonly gameState = inject(GameStateService);
    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly combatSocket = inject(CombatSocketService);
    private readonly selectedTileService = inject(SelectedTileService);
    private readonly debugModeService = inject(DebugModeStateService);

    constructor(
        private readonly playerSocket: PlayerSocketService,
        private readonly gameInitSocket: GameInitializationSocketService,
    ) {
        this.setupChannelIdSubscription();
        this.setupMovementCompletionListener();
    }

    validatePosition: (position: Position) => boolean = () => true;

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    onMouseDown(event: MouseEvent, position: Position): void {
        if (event.button === MouseButton.Right) {
            this.handleRightClick(position);
            return;
        }

        if (!this.canInteract()) {
            return;
        }

        const playerAtPosition = this.findPlayerAtPosition(position);
        if (playerAtPosition) {
            this.handlePlayerInteraction(playerAtPosition);
        } else {
            this.handleEmptyTileInteraction(position);
        }
    }

    private handlePlayerInteraction(player: Player): void {
        if (player.id === this.gameState.myPlayerId()) {
            return;
        }

        if (this.isPlayerAdjacent(player) && this.hasActionsAvailable()) {
            this.initiateCombat(player.id);
        }
    }

    private handleEmptyTileInteraction(position: Position): void {
        if (this.debugModeService.isDebugModeEnabled() || this.validatePosition(position)) {
            this.requestMovement(position);
        }
    }

    private handleRightClick(position: Position): void {
        this.selectedTileService.toggleSelectedPosition(position);
    }

    private canInteract(): boolean {
        return this.movementState() !== PlayerMovementState.Moving && !!this.channelId && this.gameState.isMyTurn();
    }

    private hasActionsAvailable(): boolean {
        const myPlayerId = this.gameState.myPlayerId();
        if (!myPlayerId) return false;

        const myPlayer = this.gamePlayerService.getPlayers().find((p) => p.id === myPlayerId);
        return myPlayer ? myPlayer.actionsPerRound > 0 : false;
    }

    private findPlayerAtPosition(position: Position): Player | undefined {
        return this.gamePlayerService
            .getPlayers()
            .find((player) => !player.hasAbandoned && player.position.row === position.row && player.position.col === position.col);
    }

    private isPlayerAdjacent(otherPlayer: Player): boolean {
        const myPlayerId = this.gameState.myPlayerId();
        if (!myPlayerId) return false;

        const myPlayer = this.gamePlayerService.getPlayers().find((p) => p.id === myPlayerId);
        if (!myPlayer) return false;

        const rowDiff = Math.abs(myPlayer.position.row - otherPlayer.position.row);
        const colDiff = Math.abs(myPlayer.position.col - otherPlayer.position.col);

        return rowDiff <= 1 && colDiff <= 1 && !(rowDiff === 0 && colDiff === 0);
    }

    private async initiateCombat(defenderId: string): Promise<void> {
        if (!this.channelId) return;

        try {
            this.movementState.set(PlayerMovementState.Moving);

            await firstValueFrom(this.combatSocket.initiateCombat(defenderId, this.channelId));

            this.movementState.set(PlayerMovementState.Idle);
        } catch (error) {
            this.movementState.set(PlayerMovementState.Idle);
        }
    }

    private requestMovement(position: Position): void {
        this.movementState.set(PlayerMovementState.Moving);

        if (!this.channelId) {
            this.movementState.set(PlayerMovementState.Idle);
            return;
        }

        this.playerSocket
            .moveToPosition(this.channelId, position)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (response) => {
                    if (!response.success) {
                        this.movementState.set(PlayerMovementState.Idle);
                    }
                },
                error: () => {
                    this.movementState.set(PlayerMovementState.Idle);
                },
            });
    }

    private setupMovementCompletionListener(): void {
        this.playerSocket
            .onMovementComplete()
            .pipe(takeUntil(this.destroy$))
            .subscribe(() => {
                this.movementState.set(PlayerMovementState.Idle);
            });
    }

    private setupChannelIdSubscription(): void {
        this.gameInitSocket
            .onGameInitialized()
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => {
                if (data.success) {
                    this.channelId = data.sessionId;
                }
            });
    }
}
