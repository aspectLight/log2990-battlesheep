/* eslint-disable @typescript-eslint/no-explicit-any */
import { provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DraggableItemComponent } from '@app/components/draggable-item/draggable-item.component';
import { ITEM_TRACKING } from '@app/constants/canvas-core.constants';
import { ContainerItem } from '@app/interfaces/game/item.interface';
import { ContainerService } from '@app/services/container/container.service';
import { ItemType } from '@common/enums/item.enum';
import { DraggableItemListComponent } from './draggable-item-list.component';

fdescribe('DraggableItemListComponent', () => {
    let component: DraggableItemListComponent;
    let fixture: ComponentFixture<DraggableItemListComponent>;
    let mockItems: ContainerItem[];
    let itemsSignal: any;

    beforeEach(async () => {
        mockItems = [
            { type: ItemType.Potion, stock: 5 },
            { type: ItemType.Boat, stock: 3 },
        ];

        // Create a proper signal for items
        itemsSignal = signal(mockItems);

        const containerServiceSpy = jasmine.createSpyObj('ContainerService', [], {
            items: itemsSignal,
        });

        await TestBed.configureTestingModule({
            imports: [DraggableItemListComponent, DraggableItemComponent],
            providers: [provideZoneChangeDetection({ eventCoalescing: false }), { provide: ContainerService, useValue: containerServiceSpy }],
        }).compileComponents();

        fixture = TestBed.createComponent(DraggableItemListComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should get items from ContainerService', () => {
        expect(component.items()).toEqual(mockItems);
    });

    it('should compute correct item tracking', () => {
        expect(component.itemTracking()).toBe(ITEM_TRACKING);
    });

    // it('should compute correct item count', () => {
    //     expect(component.itemCount()).toBe(mockItems.length);
    // });

    it('should compute hasItems as true when items exist', () => {
        expect(component.hasItems()).toBeTrue();
    });

    it('should compute hasItems as false when no items exist', () => {
        // Update the items signal to be empty
        itemsSignal.set([]);
        fixture.detectChanges();

        expect(component.hasItems()).toBeFalse();
    });

    it('should render items when they exist', () => {
        const items = fixture.nativeElement.querySelectorAll('.item-wrapper');
        expect(items.length).toBe(mockItems.length);

        // Check if each item has the correct stock label
        items.forEach((item: Element, index: number) => {
            const stockLabel = item.querySelector('.stock-label');
            expect(stockLabel).not.toBeNull();
            if (stockLabel) {
                expect(stockLabel.textContent).toBe(mockItems[index].stock.toString());
            }
        });
    });

    it('should render empty state when no items exist', () => {
        // Update the items signal to be empty
        itemsSignal.set([]);
        fixture.detectChanges();

        const emptyState = fixture.nativeElement.querySelector('.no-items-message');
        expect(emptyState).toBeTruthy();
        expect(emptyState.querySelector('p').textContent).toBe('Aucun élément disponible');
    });

    it('should render correct header', () => {
        const header = fixture.nativeElement.querySelector('.items-header');
        expect(header).toBeTruthy();
        expect(header.querySelector('span').textContent).toBe('Éléments disponibles');
    });

    it('should have correct aria-label for the list', () => {
        const list = fixture.nativeElement.querySelector('.draggable-items-list');
        expect(list.getAttribute('aria-label')).toBe('Éléments glissables disponibles');
    });

    it('should render DraggableItemComponent for each item', () => {
        const draggableItems = fixture.debugElement.queryAll(By.directive(DraggableItemComponent));
        expect(draggableItems.length).toBe(mockItems.length);
    });

    it('should pass correct item to each DraggableItemComponent', () => {
        const draggableItems = fixture.debugElement.queryAll(By.directive(DraggableItemComponent));

        draggableItems.forEach((element, index) => {
            const draggableItemComponent = element.componentInstance as DraggableItemComponent;
            expect(draggableItemComponent.item()).toEqual(mockItems[index]);
        });
    });
});
