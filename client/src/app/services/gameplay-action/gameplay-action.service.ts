import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActionParameters, GameplayAction, PerformActionRequest } from '@app/interfaces/action/gameplay-action.interface';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { GameplayActionSocketService } from '@app/services/gameplay-action-socket/gameplay-action-socket.service';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';

@Injectable({
    providedIn: 'root',
})
export class GameplayActionService {
    readonly availableActions = signal<GameplayAction[]>([]);
    readonly actionInProgress = signal<boolean>(false);

    readonly hasAvailableActions = computed(() => this.availableActions().length > 0);

    private readonly destroyRef = inject(DestroyRef);
    private readonly gameplayActionSocket = inject(GameplayActionSocketService);
    private readonly gameStateService = inject(GameStateService);
    private readonly actionTimeout = 500;

    constructor() {
        this.setupSubscriptions();

        effect(() => {
            const sessionId = this.gameStateService.sessionId();
            if (sessionId) {
                this.gameplayActionSocket.requestAvailableActions(sessionId);
            }
        });
    }

    performAction(params: ActionParameters): void {
        // Using || instead of ?? here as we're performing boolean operations to check if any condition is true, not handling null/undefined cases
        // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
        const playerId = params.playerId || this.gameStateService.currentPlayerId();
        // Using || instead of ?? here as we're performing boolean operations to check if any condition is true, not handling null/undefined cases
        // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
        const channelId = params.channelId || this.gameStateService.sessionId();

        if (!playerId || !channelId) {
            return;
        }

        this.actionInProgress.set(true);

        const request = this.createActionRequest(params.type, params.targetPosition, playerId, channelId);

        this.gameplayActionSocket.performAction(request);
        this.resetActionState();
    }

    private createActionRequest(type: GameplayActionType, targetPosition: GridCoordinate, playerId: string, channelId: string): PerformActionRequest {
        const actionId = `${type}_${targetPosition.row}_${targetPosition.col}`;

        return {
            actionId,
            playerId,
            channelId,
            targetPosition,
            type,
        };
    }

    private resetActionState(): void {
        setTimeout(() => {
            this.actionInProgress.set(false);
        }, this.actionTimeout);
    }

    private setupSubscriptions(): void {
        this.gameplayActionSocket
            .getAvailableActionsUpdates()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((actions) => {
                this.availableActions.set(actions);
            });
    }
}
