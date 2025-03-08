import { CommonModule } from '@angular/common';
import { Component, Signal, computed, inject } from '@angular/core';
import { DraggableItemComponent } from '@app/directives/components/editor/draggable-item/draggable-item.component';
import { ContainerService } from '@app/services/editor/core/container.service';
import { ContainerItem } from '@app/shared/interfaces/game-edition/container.interface';

interface ItemTrackingConfig {
    trackBy: (item: ContainerItem) => string;
}

const ITEM_TRACKING: ItemTrackingConfig = {
    trackBy: (item: ContainerItem) => item.type,
};

@Component({
    selector: 'app-draggable-item-list',
    imports: [CommonModule, DraggableItemComponent],
    templateUrl: './draggable-item-list.component.html',
    styleUrl: './draggable-item-list.component.scss',
})
export class DraggableItemListComponent {
    readonly items: Signal<ContainerItem[]>;
    readonly itemTracking = computed(() => ITEM_TRACKING);
    readonly itemCount = computed(() => this.items().length);
    readonly hasItems = computed(() => this.itemCount() > 0);

    private readonly containerService = inject(ContainerService);

    constructor() {
        this.items = this.containerService.items;
    }
}
