import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { ItemType } from '@common/enums/item.enum';

@Component({
    selector: 'app-inventory-choice-modal',
    templateUrl: './inventory-choice-modal.component.html',
    styleUrls: ['./inventory-choice-modal.component.scss'],
    imports: [CommonModule, MatButtonModule, MatIconModule],
})
export class InventoryChoiceModalComponent {
    selectedItem: ItemType | null = null;

    private readonly inventoryService = inject(PlayerInventoryService);

    get isVisible() {
        return this.inventoryService.isChoiceModalVisible();
    }

    get currentItems() {
        return this.inventoryService.getInventoryItemTypes();
    }

    get newItemType() {
        return this.inventoryService.newItem();
    }

    get position() {
        return this.inventoryService.itemPosition();
    }

    get autoSelectionMade() {
        return this.inventoryService.autoSelectionMade();
    }

    getItemIcon(type: ItemType): string {
        return ITEM_IMAGES_PATHS[type];
    }

    getItemName(type: ItemType): string {
        return ITEM_LABELS[type];
    }

    selectItem(item: ItemType): void {
        this.selectedItem = item;
    }

    isItemSelected(item: ItemType): boolean {
        return this.selectedItem === item || (this.autoSelectionMade === item && this.autoSelectionMade !== null);
    }

    confirmChoice(): void {
        if (this.selectedItem && this.position) {
            this.inventoryService.makeInventoryChoice(this.selectedItem, this.position);
            this.selectedItem = null;
            this.inventoryService.closeChoiceModal();
        }
    }

    rejectNewItem(): void {
        if (this.position) {
            this.inventoryService.rejectNewItem(this.position);
            this.selectedItem = null;
            this.inventoryService.closeChoiceModal();
        }
    }
}
