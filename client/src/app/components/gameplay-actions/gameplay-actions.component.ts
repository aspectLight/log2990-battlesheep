import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GameplayActionButtonComponent } from '@app/components/gameplay-action-button/gameplay-action-button.component';
import { ACTION_PANEL_CONFIG } from '@app/constants/gameplay-actions.constants';
import { ACTION_ICONS } from '@app/constants/images.constants';
import { ActionPanelState, DisabledReason, PlayerMovementState } from '@app/enums/gameplay.enum';
import { ActionParameters, GameplayAction } from '@app/interfaces/action/gameplay-action.interface';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { GameplayActionService } from '@app/services/gameplay-action/gameplay-action.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';

@Component({
    selector: 'app-gameplay-actions',
    imports: [CommonModule, GameplayActionButtonComponent, MatIconModule],
    templateUrl: './gameplay-actions.component.html',
    styleUrls: ['./gameplay-actions.component.scss'],
})
export class GameplayActionsComponent {
    readonly gameplayActionType = GameplayActionType;
    readonly disabledReasonEnum = DisabledReason;

    readonly currentPlayer = computed(() => {
        const players = this.playerService.getPlayers();
        const playerId = this.socketClient.getSocketId();
        return players.find((p) => p.id === playerId);
    });

    readonly actionsRemaining = computed(() => {
        const player = this.currentPlayer();
        return player?.actionsPerRound || 0;
    });

    readonly isMyTurn = computed(() => {
        return this.gameState.isMyTurn();
    });

    readonly isPlayerMoving = computed(() => {
        return this.canvasController.movementState() === PlayerMovementState.Moving;
    });

    readonly attackActions = computed(() =>
        this.gameplayActionService.availableActions().filter((action) => action.type === GameplayActionType.AttackPlayer),
    );

    readonly doorActions = computed(() =>
        this.gameplayActionService.availableActions().filter((action) => action.type === GameplayActionType.ToggleDoor),
    );

    readonly hasAvailableActions = computed(() => this.gameplayActionService.hasAvailableActions());

    readonly actionPanelState = computed(() => {
        if (this.isPlayerMoving()) {
            return ActionPanelState.PlayerMoving;
        }
        if (!this.isMyTurn()) {
            return ActionPanelState.NotYourTurn;
        }
        if (this.actionsRemaining() <= 0) {
            return ActionPanelState.NoActionsRemaining;
        }
        return ActionPanelState.ActionsAvailable;
    });

    protected readonly actionPanelStateEnum = ActionPanelState;
    protected readonly actionPanelConfig = ACTION_PANEL_CONFIG;

    private readonly gameState = inject(GameStateService);
    private readonly canvasController = inject(GameCanvasControllerService);
    private readonly playerService = inject(GamePlayerService);
    private readonly socketClient = inject(SocketClientService);
    private readonly gameplayActionService = inject(GameplayActionService);

    onActionClick(action: GameplayAction): void {
        if (this.actionsRemaining() <= 0 || !this.isMyTurn() || this.isPlayerMoving()) {
            return;
        }

        const params: ActionParameters = {
            type: action.type,
            targetPosition: action.targetPosition,
        };
        this.gameplayActionService.performAction(params);
    }

    getActionIcon(action: GameplayAction): string {
        return ACTION_ICONS[action.type];
    }

    isActionDisabled(): boolean {
        return this.isActionBlocked() || this.isActionUnavailable();
    }

    getDisabledReason(): DisabledReason {
        if (!this.isMyTurn()) {
            return DisabledReason.NotYourTurn;
        }
        if (this.isPlayerMoving()) {
            return DisabledReason.PlayerMoving;
        }
        if (this.actionsRemaining() <= 0) {
            return DisabledReason.NoActionsRemaining;
        }
        if (this.gameplayActionService.actionInProgress()) {
            return DisabledReason.ActionInProgress;
        }
        return DisabledReason.None;
    }

    private isActionUnavailable(): boolean {
        const noActions = this.actionsRemaining() <= 0;
        const notMyTurn = !this.isMyTurn();
        return noActions || notMyTurn;
    }

    private isActionBlocked(): boolean {
        const inProgress = this.gameplayActionService.actionInProgress();
        const moving = this.isPlayerMoving();
        return inProgress || moving;
    }
}
