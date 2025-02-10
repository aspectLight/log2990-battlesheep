import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { DraggableItemComponent } from '@app/components/draggable-item/draggable-item.component';
import { DRAGGABLE_ITEMS, DraggableItem, DragState, ItemDeletionEvent, ItemDragEvent, ItemType } from '@app/constants/edition-view.constant';

@Component({
    selector: 'app-draggable-items-list',
    imports: [CommonModule, DraggableItemComponent],
    templateUrl: './draggable-items-list.component.html',
    styleUrl: './draggable-items-list.component.scss',
})
export class DraggableItemsListComponent implements OnChanges {
    @Input() items: DraggableItem[] = DRAGGABLE_ITEMS;

    @Input() itemDragEvent: ItemDragEvent | null = null;
    @Input() itemDeletionEvent: ItemDeletionEvent | null = null;

    onDragStart(itemType: ItemType): void {
        console.log('Drag started for:', itemType);
    }

    onDragEnd(itemType: ItemType): void {
        console.log('Drag ended for:', itemType);
    }

    ngOnChanges(changes: SimpleChanges) {
        if (changes['itemDragEvent'] && this.itemDragEvent) {
            if (this.itemDragEvent.state === DragState.Success) {
                this.updateItemStock(this.itemDragEvent.type);
            }
        }

        if (changes['itemDeletionEvent'] && this.itemDeletionEvent) {
            this.addBackToStock(this.itemDeletionEvent.type);
        }
    }

    private updateItemStock(itemType: ItemType): void {
        const item = this.items.find((i) => i.type === itemType);
        if (item) {
            item.stock -= 1;
        }
    }

    private addBackToStock(itemType: ItemType): void {
        const item = this.items.find((i) => i.type === itemType);
        if (item) {
            item.stock += 1;
        }
    }
}
