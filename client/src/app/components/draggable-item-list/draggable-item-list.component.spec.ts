/* import { Signal, WritableSignal, provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ITEM_TRACKING } from '@app/constants/canvas-core.constants';
import { ContainerItem } from '@app/interfaces/game.interface';
import { ContainerService } from '@app/services/container/container.service';
import { ItemType } from '@common/enums/item.enum';
import { DraggableItemListComponent } from './draggable-item-list.component';

// Constants
const INITIAL_ITEM_COUNT = 3;

fdescribe('DraggableItemListComponent', () => {
    let component: DraggableItemListComponent;
    let fixture: ComponentFixture<DraggableItemListComponent>;
    let mockContainerService: jasmine.SpyObj<ContainerService>;
    let mockItemsSignal: Signal<ContainerItem[]>;
    let itemsWritableSignal: WritableSignal<ContainerItem[]>;

    const mockItems: ContainerItem[] = [
        { stock: 5, type: ItemType.Potion },
        { stock: 3, type: ItemType.Trap },
        { stock: 0, type: ItemType.Booster },
    ];

    beforeEach(async () => {
        // Create mock items signal
        itemsWritableSignal = signal<ContainerItem[]>(mockItems);
        mockItemsSignal = itemsWritableSignal.asReadonly();

        // Create mock container service
        mockContainerService = jasmine.createSpyObj('ContainerService', [], {
            items: mockItemsSignal,
        });

        await TestBed.configureTestingModule({
            imports: [DraggableItemListComponent],
            providers: [{ provide: ContainerService, useValue: mockContainerService }, provideZoneChangeDetection({ eventCoalescing: false })],
        }).compileComponents();

        fixture = TestBed.createComponent(DraggableItemListComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should get items from ContainerService', () => {
        expect(component.items).toBe(mockItemsSignal);
        expect(component.items()).toEqual(mockItems);
    });

    it('should compute itemTracking correctly', () => {
        expect(component.itemTracking()).toBe(ITEM_TRACKING);
    });

    it('should compute itemCount correctly', () => {
        expect(component.itemCount()).toBe(mockItems.length);
    });

    it('should compute hasItems as true when items exist', () => {
        expect(component.hasItems()).toBeTrue();
    });

    it('should compute hasItems as false when no items exist', () => {
        // Update the mock items signal to be empty
        itemsWritableSignal.set([]);
        fixture.detectChanges();

        expect(component.hasItems()).toBeFalse();
    });

    it('should render draggable items when items exist', () => {
        const itemElements = fixture.debugElement.queryAll(By.css('app-draggable-item'));
        expect(itemElements.length).toBe(mockItems.length);
    });

    it('should pass correct item to each draggable-item component', () => {
        const itemElements = fixture.debugElement.queryAll(By.css('app-draggable-item'));

        itemElements.forEach((element, index) => {
            expect(element.componentInstance.item()).toEqual(mockItems[index]);
        });
    });

    it('should display no-items message when no items exist', () => {
        // Initially no message is shown
        expect(fixture.debugElement.query(By.css('.no-items-message'))).toBeFalsy();

        // Update the mock items signal to be empty
        itemsWritableSignal.set([]);
        fixture.detectChanges();

        // Now the message should be shown
        const noItemsMessage = fixture.debugElement.query(By.css('.no-items-message'));
        expect(noItemsMessage).toBeTruthy();
        expect(noItemsMessage.nativeElement.textContent).toContain('Aucun élément disponible');
    });

    it('should update when items change', () => {
        // Initially 3 items
        expect(fixture.debugElement.queryAll(By.css('app-draggable-item')).length).toBe(INITIAL_ITEM_COUNT);

        // Update to 2 items
        const updatedItems = [
            { stock: 5, type: ItemType.Potion },
            { stock: 3, type: ItemType.Trap },
        ];
        itemsWritableSignal.set(updatedItems);
        fixture.detectChanges();

        // Now only 2 items should be shown
        expect(fixture.debugElement.queryAll(By.css('app-draggable-item')).length).toBe(2);
        expect(component.itemCount()).toBe(2);
    });

    it('should have correct ARIA attributes for accessibility', () => {
        const listElement = fixture.debugElement.query(By.css('.draggable-items-list'));
        expect(listElement.attributes['aria-label']).toBeTruthy();
    });
});
*/
