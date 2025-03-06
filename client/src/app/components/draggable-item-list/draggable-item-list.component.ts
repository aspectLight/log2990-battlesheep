import { CommonModule } from '@angular/common';
import { Component, Signal } from '@angular/core';
import { DraggableItemComponent } from '@app/components/draggable-item/draggable-item.component';
import { ContainerService } from '@app/services/game-edition/container.service';
import { ContainerItem } from '@app/shared/interfaces/game-edition/container.interface';

@Component({
    selector: 'app-draggable-item-list',
    imports: [CommonModule, DraggableItemComponent],
    templateUrl: './draggable-item-list.component.html',
    styleUrl: './draggable-item-list.component.scss',
})
export class DraggableItemListComponent {
    readonly items: Signal<ContainerItem[]>;

    constructor(private readonly containerService: ContainerService) {
        this.items = this.containerService.items;
    }
}
