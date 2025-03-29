import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy, inject, input, output } from '@angular/core';
import { ACTION_LABELS, DOOR_ACTION_LABELS } from '@app/constants/gameplay-actions.constants';
import { ACTION_ICONS } from '@app/constants/images.constants';
import { GameplayAction } from '@app/interfaces/gameplay-action.interface';
import { BoardStateService } from '@app/services/board-state.service';
import { EdgeHighlightRendererService } from '@app/services/edge-highlight-renderer.service';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { DoorState, TileType } from '@common/enums/tile.enum';

export enum DisabledReason {
    NotYourTurn = 'notYourTurn',
    NoActionsRemaining = 'noActionsRemaining',
    ActionInProgress = 'actionInProgress',
    PlayerMoving = 'playerMoving',
    None = 'none',
}

const DISABLED_TOOLTIPS: Record<DisabledReason, string> = {
    [DisabledReason.NotYourTurn]: 'Attendez votre tour pour utiliser cette action',
    [DisabledReason.NoActionsRemaining]: 'Vous avez utilisé toutes vos actions pour ce tour',
    [DisabledReason.ActionInProgress]: 'Action en cours...',
    [DisabledReason.PlayerMoving]: "Impossible d'effectuer des actions pendant un déplacement",
    [DisabledReason.None]: '',
};

@Component({
    selector: 'app-gameplay-action-button',
    imports: [CommonModule],
    templateUrl: './gameplay-action-button.component.html',
    styleUrls: ['./gameplay-action-button.component.scss'],
})
export class GameplayActionButtonComponent implements OnDestroy {
    action = input.required<GameplayAction>();
    disabled = input<boolean>(false);
    disabledReason = input<DisabledReason>(DisabledReason.None);
    actionClick = output<GameplayAction>();

    readonly gameplayActionType = GameplayActionType;
    readonly disabledReasonEnum = DisabledReason;

    private readonly boardService = inject(BoardStateService);

    constructor(private readonly edgeHighlightRenderer: EdgeHighlightRendererService) {}

    @HostListener('mouseenter')
    onMouseEnter(): void {
        this.edgeHighlightRenderer.highlightPosition(this.action().targetPosition);
    }

    @HostListener('mouseleave')
    onMouseLeave(): void {
        this.edgeHighlightRenderer.clear();
    }

    ngOnDestroy(): void {
        this.edgeHighlightRenderer.clear();
    }

    getActionIcon(): string {
        return ACTION_ICONS[this.action().type];
    }

    getActionLabel(): string {
        if (this.action().type === GameplayActionType.ToggleDoor) {
            return this.isDoorOpen() ? DOOR_ACTION_LABELS.close : DOOR_ACTION_LABELS.open;
        }
        return ACTION_LABELS[this.action().type];
    }

    getDisabledTooltip(): string {
        return DISABLED_TOOLTIPS[this.disabledReason()];
    }

    onButtonClick(): void {
        if (!this.disabled()) {
            this.actionClick.emit(this.action());
        }
    }

    private isDoorOpen(): boolean {
        const tile = this.boardService.getTileAt(this.action().targetPosition);
        return tile.type === TileType.Door && tile.doorState === DoorState.Open;
    }
}
