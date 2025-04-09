import { CommonModule } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InventoryChoiceModalComponent } from '@app/components/inventory-choice-modal/inventory-choice-modal.component';
import { ITEM_INFO } from '@app/constants/element-descriptions.constants';
import { ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { InventoryItem } from '@app/interfaces/game/item.interface';
import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { ItemType } from '@common/enums/item.enum';

@Component({
    selector: 'app-inventory',
    imports: [CommonModule, MatIconModule, MatTooltipModule, InventoryChoiceModalComponent],
    templateUrl: './inventory.component.html',
    styleUrls: ['./inventory.component.scss'],
})
export class InventoryComponent implements OnDestroy {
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

    getItemDescription(type: ItemType): string {
        return ITEM_INFO[type].description;
    }

    getItemTooltip(type: ItemType): string {
        const info = ITEM_INFO[type];
        return `${info.name}\n${info.description}`;
    }

    ngOnDestroy(): void {
        this.inventoryService.clear();
    }
}
