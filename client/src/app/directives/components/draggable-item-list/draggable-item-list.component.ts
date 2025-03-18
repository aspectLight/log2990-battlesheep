import { CommonModule } from '@angular/common';
import { Component, Signal, computed, inject } from '@angular/core';
import { ITEM_TRACKING } from '@app/constants/canvas-core.constants';
import { DraggableItemComponent } from '@app/directives/components/draggable-item/draggable-item.component';
import { ContainerItem } from '@app/interfaces/game.interface';
import { ContainerService } from '@app/services/container.service/container.service';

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
