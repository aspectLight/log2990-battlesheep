import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { DraggableItemComponent } from '@app/components/draggable-item/draggable-item.component';
import { DraggableItem, DragState, ItemDeletionEvent, ItemDragEvent } from '@app/constants/edition-view.constant';
import { ItemType } from '@common/interfaces/map-grid.interface';

@Component({
    selector: 'app-draggable-items-list',
    imports: [CommonModule, DraggableItemComponent],
    templateUrl: './draggable-items-list.component.html',
    styleUrl: './draggable-items-list.component.scss',
})
export class DraggableItemsListComponent implements OnChanges {
    @Input() items: DraggableItem[] | null = null;
    @Input() itemDragEvent: ItemDragEvent | null = null;
    @Input() itemDeletionEvent: ItemDeletionEvent | null = null;

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['items']?.currentValue) {
            this.handleItemsChange(changes['items'].previousValue, changes['items'].currentValue);
        }

        this.handleDragEventChange(changes['itemDragEvent']);
        this.handleDeletionEventChange(changes['itemDeletionEvent']);
    }

    private handleItemsChange(previous: DraggableItem[] | undefined, current: DraggableItem[]): void {
        if (!previous) return;

        this.getAddedItems(previous, current);
        this.getRemovedItems(previous, current);
    }

    private handleDragEventChange(dragEventChange: SimpleChanges['itemDragEvent']): void {
        if (dragEventChange?.currentValue?.state === DragState.Success) {
            this.updateItemStock(dragEventChange.currentValue.type);
        }
    }

    private handleDeletionEventChange(deletionEventChange: SimpleChanges['itemDeletionEvent']): void {
        if (deletionEventChange?.currentValue) {
            this.addBackToStock(deletionEventChange.currentValue.type);
        }
    }

    private getAddedItems(previous: DraggableItem[], current: DraggableItem[]): DraggableItem[] {
        return current.filter((item) => !previous.some((prevItem) => prevItem.type === item.type));
    }

    private getRemovedItems(previous: DraggableItem[], current: DraggableItem[]): DraggableItem[] {
        return previous.filter((prevItem) => !current.some((item) => item.type === prevItem.type));
    }

    private updateItemStock(itemType: ItemType): void {
        const item = this.findItemByType(itemType);
        if (item) item.stock -= 1;
    }

    private addBackToStock(itemType: ItemType): void {
        const item = this.findItemByType(itemType);
        if (item) item.stock += 1;
    }

    private findItemByType(itemType: ItemType): DraggableItem | undefined {
        return this.items?.find((i) => i.type === itemType);
    }
}
