import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy, inject, input, output } from '@angular/core';
import { ACTION_ICONS } from '@app/constants/gameplay-action-icons.constants';
import { DISABLED_TOOLTIPS } from '@app/constants/gameplay-action-tooltips.constants';
import { ACTION_LABELS, DOOR_ACTION_LABELS } from '@app/constants/gameplay-actions.constants';
import { DisabledReason } from '@app/enums/gameplay.enum';
import { GameplayAction } from '@app/interfaces/gameplay-action.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { EdgeHighlightRendererService } from '@app/services/edge-highlight-renderer/edge-highlight-renderer.service';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { DoorState, TileType } from '@common/enums/tile.enum';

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
        const actionType = this.action().type;
        return ACTION_ICONS[actionType];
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
