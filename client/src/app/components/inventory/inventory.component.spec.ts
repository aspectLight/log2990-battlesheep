import { Component, provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InventoryChoiceModalComponent } from '@app/components/inventory-choice-modal/inventory-choice-modal.component';
import { ITEM_INFO } from '@app/constants/element-descriptions.constants';
import { ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { InventoryItem } from '@app/interfaces/game/item.interface';
import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { ItemType } from '@common/enums/item.enum';
import { InventoryComponent } from './inventory.component';

// Create a proper standalone mock component
@Component({
    selector: 'app-inventory-choice-modal',
    template: '',
    standalone: true,
})
class MockInventoryChoiceModalComponent {}

fdescribe('InventoryComponent', () => {
    let component: InventoryComponent;
    let fixture: ComponentFixture<InventoryComponent>;
    let playerInventoryServiceMock: any;

    const mockInventoryItems: InventoryItem[] = [{ type: ItemType.Potion }, { type: ItemType.Boat }];

    beforeEach(async () => {
        // Create a more complete mock with proper signal properties
        playerInventoryServiceMock = {
            items: () => mockInventoryItems,
            clear: jasmine.createSpy('clear'),
            isChoiceModalVisible: signal(false),
            newItem: signal(null),
            itemPosition: signal(null),
            autoSelectionMade: signal(null),
            getInventoryItemTypes: () => [],
        };

        await TestBed.configureTestingModule({
            imports: [InventoryComponent, MatIconModule, MatTooltipModule],
            providers: [
                { provide: PlayerInventoryService, useValue: playerInventoryServiceMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        })
            .overrideComponent(InventoryComponent, {
                remove: { imports: [InventoryChoiceModalComponent] },
                add: { imports: [MockInventoryChoiceModalComponent] },
            })
            .compileComponents();

        fixture = TestBed.createComponent(InventoryComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        // Assert
        expect(component).toBeTruthy();
    });

    it('should get items from PlayerInventoryService', () => {
        // Act
        const result = component.items;

        // Assert
        expect(result).toEqual(mockInventoryItems);
    });

    it('should get correct item icon', () => {
        // Act
        const result = component.getItemIcon(ItemType.Potion);

        // Assert
        expect(result).toBe(ITEM_IMAGES_PATHS[ItemType.Potion]);
    });

    it('should get correct item name', () => {
        // Act
        const result = component.getItemName(ItemType.Boat);

        // Assert
        expect(result).toBe(ITEM_LABELS[ItemType.Boat]);
    });

    it('should get correct item description', () => {
        // Act
        const result = component.getItemDescription(ItemType.Booster);

        // Assert
        expect(result).toBe(ITEM_INFO[ItemType.Booster].description);
    });

    it('should get correct item tooltip', () => {
        // Arrange
        const itemType = ItemType.Random;
        const expectedTooltip = `${ITEM_INFO[itemType].name}\n${ITEM_INFO[itemType].description}`;

        // Act
        const result = component.getItemTooltip(itemType);

        // Assert
        expect(result).toBe(expectedTooltip);
    });

    it('should call clear on PlayerInventoryService when destroyed', () => {
        // Act
        component.ngOnDestroy();

        // Assert
        expect(playerInventoryServiceMock.clear).toHaveBeenCalled();
    });

    it('should handle all item types correctly', () => {
        // Arrange
        const allItemTypes = Object.values(ItemType);

        // Act & Assert
        allItemTypes.forEach((itemType) => {
            expect(() => component.getItemIcon(itemType)).not.toThrow();
            expect(() => component.getItemName(itemType)).not.toThrow();
            expect(() => component.getItemDescription(itemType)).not.toThrow();
            expect(() => component.getItemTooltip(itemType)).not.toThrow();
        });
    });
});
