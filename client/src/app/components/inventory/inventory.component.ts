import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { InventoryChoiceModalComponent } from '@app/components/inventory-choice-modal/inventory-choice-modal.component';
import { ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { InventoryItem } from '@app/interfaces/inventory.interface';
import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { ItemType } from '@common/enums/item.enum';

@Component({
    selector: 'app-inventory',
    imports: [CommonModule, MatIconModule, InventoryChoiceModalComponent],
    templateUrl: './inventory.component.html',
    styleUrls: ['./inventory.component.scss'],
})
export class InventoryComponent {
    constructor(private readonly inventoryService: PlayerInventoryService) {}

    get items(): InventoryItem[] {
        return this.inventoryService.items();
    }

    getItemIcon(type: ItemType): string {
        return ITEM_IMAGES_PATHS[type];
    }

    getItemName(type: ItemType): string {
        return ITEM_LABELS[type];
    }
}
