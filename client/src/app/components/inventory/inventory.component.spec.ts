/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { InventoryComponent } from './inventory.component';

// Create enum for tests since we can't import the original
enum InventoryItemType {
    Potion = 'POTION',
    Weapon = 'WEAPON',
    Shield = 'SHIELD',
    Key = 'KEY',
}

// Define test item interface matching component's expected structure
interface TestInventoryItem {
    id: string;
    name: string;
    type: InventoryItemType;
    description: string;
    imageUrl: string;
}

// Constants for tests
const TEST_ITEM_COUNT = 3;
const EMPTY_ITEMS_LENGTH = 0;

describe('InventoryComponent', () => {
    let component: InventoryComponent;
    let fixture: ComponentFixture<InventoryComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [InventoryComponent],
            providers: [provideZoneChangeDetection({ eventCoalescing: false })],
        });
        fixture = TestBed.createComponent(InventoryComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should render inventory items', () => {
        const defaultItems: TestInventoryItem[] = [
            {
                id: '1',
                name: 'Potion',
                type: InventoryItemType.Potion,
                description: 'Heals 10 HP',
                imageUrl: 'assets/potion.png',
            },
            {
                id: '2',
                name: 'Sword',
                type: InventoryItemType.Weapon,
                description: '+5 Attack',
                imageUrl: 'assets/sword.png',
            },
            {
                id: '3',
                name: 'Shield',
                type: InventoryItemType.Shield,
                description: '+5 Defense',
                imageUrl: 'assets/shield.png',
            },
        ];

        // Set items using the component's accessor
        (component as any).itemsSignal.set(defaultItems);
        fixture.detectChanges();

        const itemElements = fixture.debugElement.queryAll(By.css('.inventory-item'));
        expect(itemElements.length).toBe(TEST_ITEM_COUNT);

        // Check first item's content
        const firstItem = itemElements[0];
        const firstItemImage = firstItem.query(By.css('img'));
        const firstItemName = firstItem.query(By.css('.item-name'));
        const firstItemDescription = firstItem.query(By.css('.item-description'));

        expect(firstItemImage.nativeElement.src).toContain(defaultItems[0].imageUrl);
        expect(firstItemImage.nativeElement.alt).toBe(defaultItems[0].name);
        expect(firstItemName.nativeElement.textContent).toBe(defaultItems[0].name);
        expect(firstItemDescription.nativeElement.textContent).toBe(defaultItems[0].description);
    });

    it('should render custom items', () => {
        const customItems: TestInventoryItem[] = [
            {
                id: '4',
                name: 'Custom Item',
                type: InventoryItemType.Key,
                description: 'A custom item',
                imageUrl: 'assets/custom.png',
            },
        ];

        // Set items using the component's accessor
        (component as any).itemsSignal.set(customItems);
        fixture.detectChanges();

        const itemElements = fixture.debugElement.queryAll(By.css('.inventory-item'));
        expect(itemElements.length).toBe(1);
        expect(itemElements[0].query(By.css('.item-name')).nativeElement.textContent).toBe(customItems[0].name);
    });

    it('should display empty state when no items are present', () => {
        // Set items using the component's accessor
        (component as any).itemsSignal.set([]);
        fixture.detectChanges();

        const itemElements = fixture.debugElement.queryAll(By.css('.inventory-item'));
        const emptyState = fixture.debugElement.query(By.css('.empty-inventory'));

        expect(itemElements.length).toBe(EMPTY_ITEMS_LENGTH);
        expect(emptyState).toBeTruthy();
        expect(emptyState.nativeElement.textContent).toContain('No items in inventory');
    });

    // Only test trackById if it exists on the component
    it('should track items by id', () => {
        // Check if the method exists before testing it
        if ((component as any).trackById) {
            const item: TestInventoryItem = {
                id: '1',
                name: 'Test',
                type: InventoryItemType.Potion,
                description: 'Test',
                imageUrl: 'test.png',
            };

            const trackResult = (component as any).trackById(0, item);
            expect(trackResult).toBe(item.id);
        } else {
            // Skip test if method doesn't exist
            pending('trackById method not found on component');
        }
    });
});
*/
