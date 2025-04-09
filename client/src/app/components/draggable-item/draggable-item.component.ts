import { CommonModule } from '@angular/common';
import { Component, OnDestroy, computed, input, signal } from '@angular/core';
import { DRAG_DATA_CONFIG } from '@app/constants/canvas-core.constants';
import { ITEM_DESCRIPTIONS, ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { ContainerItem } from '@app/interfaces/game/item.interface';

@Component({
    selector: 'app-draggable-item',
    imports: [CommonModule],
    templateUrl: './draggable-item.component.html',
    styleUrl: './draggable-item.component.scss',
})
export class DraggableItemComponent implements OnDestroy {
    readonly item = input.required<ContainerItem>();

    readonly itemImageUrl = computed<string>(() => ITEM_IMAGES_PATHS[this.item().type]);
    readonly itemLabel = computed<string>(() => ITEM_LABELS[this.item().type]);
    readonly itemDescription = computed<string>(() => ITEM_DESCRIPTIONS[this.item().type]);
    readonly isDisabled = computed<boolean>(() => this.item().stock === 0);
    readonly tooltipContent = computed<string>(() => `${this.itemLabel()}: ${this.itemDescription()}`);
    readonly showTooltip = signal<boolean>(false);

    private tooltipTimeoutId: number | null = null;
    private readonly tooltipDelay = 500;

    ngOnDestroy(): void {
        this.clearTooltipTimeout();
    }

    onDragStart(event: DragEvent): void {
        if (!event.dataTransfer || this.isDisabled()) return;

        const dragData = { ...DRAG_DATA_CONFIG, data: this.item().type };
        event.dataTransfer.setData(dragData.dataType, dragData.data);
    }

    showItemTooltip(): void {
        this.clearTooltipTimeout();
        this.tooltipTimeoutId = window.setTimeout(() => {
            this.showTooltip.set(true);
        }, this.tooltipDelay);
    }

    hideItemTooltip(): void {
        this.clearTooltipTimeout();
        this.showTooltip.set(false);
    }

    private clearTooltipTimeout(): void {
        if (this.tooltipTimeoutId !== null) {
            window.clearTimeout(this.tooltipTimeoutId);
            this.tooltipTimeoutId = null;
        }
    }
}
