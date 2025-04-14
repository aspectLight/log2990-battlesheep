import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ITEM_INFO } from '@app/constants/element-descriptions.constants';
import { ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { ItemType } from '@common/enums/item.enum';

@Component({
    selector: 'app-inventory-choice-modal',
    templateUrl: './inventory-choice-modal.component.html',
    styleUrls: ['./inventory-choice-modal.component.scss'],
    imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule],
})
export class InventoryChoiceModalComponent {
    isNewItemSelected = false;

    private selectedItem: ItemType | null = null;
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

    get isConfirmDisabled(): boolean {
        return !this.isSelectionMade || this.isAutoSelectionDone;
    }

    private get isSelectionMade(): boolean {
        return this.selectedItem !== null || this.isNewItemSelected;
    }

    private get isAutoSelectionDone(): boolean {
        return this.autoSelectionMade !== null;
    }

    getItemIcon(type: ItemType): string {
        return ITEM_IMAGES_PATHS[type];
    }

    getItemName(type: ItemType): string {
        return ITEM_LABELS[type];
    }

    getItemDescription(type: ItemType): string {
        return ITEM_INFO[type].description;
    }

    getItemTooltip(type: ItemType): string {
        const info = ITEM_INFO[type];
        return `${info.name}\n${info.description}`;
    }

    selectItem(item: ItemType): void {
        this.selectedItem = item;
        this.isNewItemSelected = false;
    }

    selectNewItem(): void {
        this.selectedItem = null;
        this.isNewItemSelected = true;
    }

    isItemSelected(item: ItemType): boolean {
        const isManuallySelected = this.selectedItem === item;
        const isAutomaticallySelected = this.autoSelectionMade === item && this.autoSelectionMade !== null;
        return isManuallySelected || isAutomaticallySelected;
    }

    processSelection(): void {
        if (this.isNewItemSelected && this.position) {
            this.inventoryService.rejectNewItem(this.position);
            this.resetAndCloseModal();
        } else if (this.selectedItem && this.position) {
            this.inventoryService.makeInventoryChoice(this.selectedItem, this.position);
            this.resetAndCloseModal();
        }
    }

    private resetAndCloseModal(): void {
        this.selectedItem = null;
        this.isNewItemSelected = false;
        this.inventoryService.closeChoiceModal();
    }
}
