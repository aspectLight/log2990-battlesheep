import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
import { ITEM_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { ITEM_LABELS } from '@app/shared/constants/assets/labels.constants';

import { ContainerItem } from '@app/shared/interfaces/game-edition/container.interface';

@Component({
    selector: 'app-draggable-item',
    imports: [CommonModule],
    templateUrl: './draggable-item.component.html',
    styleUrl: './draggable-item.component.scss',
})
export class DraggableItemComponent {
    item = input.required<ContainerItem>();

    get itemImageUrl(): string {
        return ITEM_IMAGES_PATHS[this.item().type];
    }

    get itemLabel(): string {
        return ITEM_LABELS[this.item().type];
    }

    get isDisabled(): boolean {
        return this.item().stock === 0;
    }

    onDragStart(event: DragEvent): void {
        event.dataTransfer?.setData('text/plain', this.item().type);
    }
}
