import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DraggableItem, imageMapping } from '@app/constants/edition-view.constant';
import { ItemType } from '@common/interfaces/map-grid.interface';

@Component({
    selector: 'app-draggable-item',
    imports: [CommonModule],
    templateUrl: './draggable-item.component.html',
    styleUrl: './draggable-item.component.scss',
})
export class DraggableItemComponent {
    @Input() item: DraggableItem;
    @Output() dragEnd = new EventEmitter<ItemType>();
    @Output() dragStart = new EventEmitter<ItemType>();

    get itemImageUrl(): string {
        return imageMapping[this.item.type];
    }

    get isDisabled(): boolean {
        return this.item.stock === 0;
    }

    onDragStart(event: DragEvent): void {
        event.dataTransfer?.setData('text/plain', this.item.type);
        this.dragStart.emit(this.item.type);
    }

    onDragEnd(): void {
        this.dragEnd.emit(this.item.type);
    }
}
