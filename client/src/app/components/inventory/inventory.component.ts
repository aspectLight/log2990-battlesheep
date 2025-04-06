import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MOCK_INVENTORY_ITEMS } from '@app/constants/inventory.constants';
import { InventoryItem } from '@app/interfaces/inventory.interface';

@Component({
    selector: 'app-inventory',
    imports: [CommonModule, MatIconModule],
    templateUrl: './inventory.component.html',
    styleUrls: ['./inventory.component.scss'],
})
export class InventoryComponent {
    readonly items: readonly InventoryItem[] = MOCK_INVENTORY_ITEMS;
}
