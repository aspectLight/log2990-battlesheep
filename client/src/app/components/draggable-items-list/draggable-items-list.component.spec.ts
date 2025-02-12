/* eslint-disable */
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DraggableItemComponent } from '@app/components/draggable-item/draggable-item.component';
import { DraggableItem, DragState, ItemDeletionEvent, ItemDragEvent } from '@app/constants/edition-view.constant';
import { DraggableItemsListComponent } from './draggable-items-list.component';

describe('DraggableItemsListComponent', () => {
    let component: DraggableItemsListComponent;
    let fixture: ComponentFixture<DraggableItemsListComponent>;

    const mockItems: DraggableItem[] = [
        { name: 'Potion', type: 'potion', stock: 5 },
        { name: 'Trap', type: 'trap', stock: 3 },
    ];

    const mockDragEvent: ItemDragEvent = {
        state: DragState.Success,
        type: 'potion',
    };

    const mockDeletionEvent: ItemDeletionEvent = {
        type: 'trap',
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [CommonModule, DraggableItemComponent, DraggableItemsListComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(DraggableItemsListComponent);
        component = fixture.componentInstance;
        component.items = mockItems; // Set initial items
        fixture.detectChanges();
    });

    it('should create the component', () => {
        expect(component).toBeTruthy();
    });

    it('should handle item addition correctly', () => {
        const newItem: DraggableItem = { name: 'Booster', type: 'booster', stock: 10 };
        component.items = [...mockItems, newItem];
        fixture.detectChanges();

        expect(component.items.length).toBe(3);
        expect(component.items[2].type).toBe('booster');
    });

    it('should handle item removal correctly', () => {
        component.items = [mockItems[0]];
        fixture.detectChanges();

        expect(component.items.length).toBe(1);
        expect(component.items.find((item) => item.type === 'trap')).toBeUndefined();
    });

    it('should update item stock when a drag event is successful', () => {
        component.itemDragEvent = mockDragEvent;
        component.ngOnChanges({
            itemDragEvent: { currentValue: mockDragEvent } as any,
        });
        fixture.detectChanges();

        const updatedItem = component.items?.find((item) => item.type === 'potion');
        expect(updatedItem?.stock).toBe(4);
    });

    it('should revert item stock when an item is deleted', () => {
        component.itemDeletionEvent = mockDeletionEvent;
        component.ngOnChanges({
            itemDeletionEvent: { currentValue: mockDeletionEvent } as any,
        });
        fixture.detectChanges();

        const updatedItem = component.items?.find((item) => item.type === 'trap');
        expect(updatedItem?.stock).toBe(4);
    });

    it('should handle null items gracefully', () => {
        component.items = null;
        fixture.detectChanges();

        expect(component.items).toBeNull();
    });

    it('should handle null drag event gracefully', () => {
        component.itemDragEvent = null;
        fixture.detectChanges();

        expect(component.itemDragEvent).toBeNull();
    });

    it('should handle null deletion event gracefully', () => {
        component.itemDeletionEvent = null;
        fixture.detectChanges();
        expect(component.itemDeletionEvent).toBeNull();
    });

    it('should properly add items when input is changed', () => {
        const newItem: DraggableItem = { name: 'Flag', type: 'flag', stock: 2 };
        component.items = [...mockItems, newItem];
        fixture.detectChanges();

        const addedItem = component.items.find((item) => item.type === 'flag');
        expect(addedItem).toBeDefined();
        expect(addedItem?.name).toBe('Flag');
        expect(addedItem?.stock).toBe(2);
    });
});
