import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { MouseButton } from '@app/enums/game.enum';
import { PlayerMovementState } from '@app/enums/gameplay.enum';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { PlayerSocketService } from '@app/services/player-socket/player-socket.service';
import { SelectedTileService } from '@app/services/selected-tile/selected-tile.service';
import { Subject, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameCanvasControllerService implements OnDestroy {
    readonly movementState = signal<PlayerMovementState>(PlayerMovementState.Idle);

    private channelId: string | undefined;
    private readonly destroy$ = new Subject<void>();
    private readonly gameState = inject(GameStateService);
    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly selectedTileService = inject(SelectedTileService);
    private readonly debugModeService = inject(DebugModeStateService);
    private readonly playerSocket = inject(PlayerSocketService);
    private readonly gameInitSocket = inject(GameInitializationSocketService);

    constructor() {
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

        this.handleLeftClick(position);
    }

    private handleLeftClick(position: Position): void {
        const playerAtPosition = this.findPlayerAtPosition(position);
        if (playerAtPosition) {
            if (playerAtPosition.id === this.gameState.myPlayerId()) {
                return;
            }
        } else if (this.validatePosition(position) && !this.debugModeService.isDebugModeEnabled()) {
            this.requestMovement(position);
        }
    }

    private handleRightClick(position: Position): void {
        if (this.debugModeService.isDebugModeEnabled() && this.canInteract()) {
            this.requestMovement(position);
        } else {
            this.selectedTileService.toggleSelectedPosition(position);
        }
    }

    private canInteract(): boolean {
        const isTimerInTransition = this.gameState.timer() <= 2;
        return this.movementState() !== PlayerMovementState.Moving && !!this.channelId && this.gameState.isMyTurn() && !isTimerInTransition;
    }

    private findPlayerAtPosition(position: Position): Player | undefined {
        return this.gamePlayerService
            .getPlayers()
            .find((player) => !player.hasAbandoned && player.position.row === position.row && player.position.col === position.col);
    }

    private requestMovement(position: Position): void {
        if (!this.channelId) {
            this.movementState.set(PlayerMovementState.Idle);
            return;
        }

        this.movementState.set(PlayerMovementState.Moving);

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
