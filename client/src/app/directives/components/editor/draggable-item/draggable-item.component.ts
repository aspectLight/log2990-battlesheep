import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { ITEM_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { ITEM_LABELS } from '@app/shared/constants/assets/labels.constants';

import { ContainerItem } from '@app/shared/interfaces/game-edition/container.interface';

interface DragDataTransfer {
    dataType: string;
    data: string;
}

const DRAG_DATA_CONFIG: DragDataTransfer = {
    dataType: 'text/plain',
    data: '',
};

@Component({
    selector: 'app-draggable-item',
    imports: [CommonModule],
    templateUrl: './draggable-item.component.html',
    styleUrl: './draggable-item.component.scss',
})
export class DraggableItemComponent {
    readonly item = input.required<ContainerItem>();

    readonly itemImageUrl = computed<string>(() => ITEM_IMAGES_PATHS[this.item().type]);
    readonly itemLabel = computed<string>(() => ITEM_LABELS[this.item().type]);
    readonly isDisabled = computed<boolean>(() => this.item().stock === 0);

    onDragStart(event: DragEvent): void {
        if (!event.dataTransfer || this.isDisabled()) return;

        const dragData = { ...DRAG_DATA_CONFIG, data: this.item().type };
        event.dataTransfer.setData(dragData.dataType, dragData.data);
    }
}
