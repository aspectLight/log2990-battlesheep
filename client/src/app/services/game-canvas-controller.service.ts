import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { Position } from '@app/interfaces/game.interface';
import { GameStateService } from '@app/services/game-info.service';
import { GameInitializationSocketService } from '@app/services/websockets/game-initialization-socket.service';
import { PlayerSocketService } from '@app/services/websockets/player-socket.service';
import { Subject, takeUntil } from 'rxjs';

/**
 * Enum representing the possible movement states for a player
 */
export enum PlayerMovementState {
    Idle = 'IDLE',
    Moving = 'MOVING',
}

/**
 * Service responsible for handling canvas interactions and translating them
 * into game actions via socket communications
 */
@Injectable({
    providedIn: 'root',
})
export class GameCanvasControllerService implements OnDestroy {
    readonly movementState = signal<PlayerMovementState>(PlayerMovementState.Idle);

    private channelId: string | undefined;
    private readonly destroy$ = new Subject<void>();
    private readonly gameState = inject(GameStateService);

    constructor(
        private readonly playerSocket: PlayerSocketService,
        private readonly gameInitSocket: GameInitializationSocketService,
    ) {
        this.setupChannelIdSubscription();
        this.setupMovementCompletionListener();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    onMouseDown(event: MouseEvent, position: Position): void {
        if (this.canMove()) {
            this.requestMovement(position);
        }
    }

    private canMove(): boolean {
        return this.movementState() !== PlayerMovementState.Moving && !!this.channelId && this.gameState.isMyTurn();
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
