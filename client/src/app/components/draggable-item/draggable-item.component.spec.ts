/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { Component, provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DRAG_DATA_CONFIG } from '@app/constants/canvas-core.constants';
import { ITEM_DESCRIPTIONS, ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { ContainerItem } from '@app/interfaces/game.interface';
import { ItemType } from '@common/enums/item.enum';
import { DraggableItemComponent } from './draggable-item.component';

// Constants for testing
const TOOLTIP_DELAY = 500; // Matches the private tooltipDelay in the component
const TEST_STOCK = 5;
const TEST_TIMEOUT_ID = 123;

// Create a host component to test the component with required inputs
@Component({
    template: '<app-draggable-item [item]="item"></app-draggable-item>',
    imports: [DraggableItemComponent],
    standalone: true,
})
class TestHostComponent {
    item: ContainerItem = {
        stock: TEST_STOCK,
        type: ItemType.Potion,
    };
}

fdescribe('DraggableItemComponent', () => {
    let hostComponent: TestHostComponent;
    let component: DraggableItemComponent;
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [provideZoneChangeDetection({ eventCoalescing: false })],
        }).compileComponents();

        fixture = TestBed.createComponent(TestHostComponent);
        hostComponent = fixture.componentInstance;
        component = fixture.debugElement.children[0].componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should receive item input', () => {
        expect(component.item()).toEqual(hostComponent.item);
    });

    it('should compute itemImageUrl based on item type', () => {
        expect(component.itemImageUrl()).toBe(ITEM_IMAGES_PATHS[ItemType.Potion]);
    });

    it('should compute itemLabel based on item type', () => {
        expect(component.itemLabel()).toBe(ITEM_LABELS[ItemType.Potion]);
    });

    it('should compute itemDescription based on item type', () => {
        expect(component.itemDescription()).toBe(ITEM_DESCRIPTIONS[ItemType.Potion]);
    });

    it('should compute tooltipContent correctly', () => {
        const expectedContent = `${ITEM_LABELS[ItemType.Potion]}: ${ITEM_DESCRIPTIONS[ItemType.Potion]}`;
        expect(component.tooltipContent()).toBe(expectedContent);
    });

    it('should compute isDisabled as false when stock > 0', () => {
        expect(component.isDisabled()).toBeFalse();
    });

    it('should compute isDisabled as true when stock = 0', () => {
        hostComponent.item = {
            ...hostComponent.item,
            stock: 0,
        };
        fixture.detectChanges();

        expect(component.isDisabled()).toBeTrue();
    });

    it('should set draggable attribute based on isDisabled', () => {
        const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
        expect(draggableElement.attributes['draggable']).toBe('true');

        hostComponent.item = {
            ...hostComponent.item,
            stock: 0,
        };
        fixture.detectChanges();

        expect(draggableElement.attributes['draggable']).toBe('false');
    });

    it('should set aria-disabled attribute based on isDisabled', () => {
        const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
        expect(draggableElement.attributes['aria-disabled']).toBe('false');

        hostComponent.item = {
            ...hostComponent.item,
            stock: 0,
        };
        fixture.detectChanges();

        expect(draggableElement.attributes['aria-disabled']).toBe('true');
    });

    it('should add disabled class when isDisabled is true', () => {
        const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
        expect(draggableElement.classes['disabled']).toBeFalsy();

        hostComponent.item = {
            ...hostComponent.item,
            stock: 0,
        };
        fixture.detectChanges();

        expect(draggableElement.classes['disabled']).toBeTrue();
    });

    it('should set aria-label with the item label', () => {
        const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
        expect(draggableElement.attributes['aria-label']).toBe('Drag ' + ITEM_LABELS[ItemType.Potion]);
    });

    it('should render image with correct src and alt attributes', () => {
        const img = fixture.debugElement.query(By.css('img'));
        expect(img.attributes['src']).toBe(ITEM_IMAGES_PATHS[ItemType.Potion]);
        expect(img.attributes['alt']).toBe(ITEM_LABELS[ItemType.Potion]);
    });

    it('should handle dragstart event when not disabled', () => {
        const dataTransfer = jasmine.createSpyObj('DataTransfer', ['setData']);

        // Create a custom event instead of using the DragEvent constructor
        const dragEvent = new CustomEvent('dragstart');
        Object.defineProperty(dragEvent, 'dataTransfer', {
            value: dataTransfer,
        });

        const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
        draggableElement.triggerEventHandler('dragstart', dragEvent);

        expect(dataTransfer.setData).toHaveBeenCalledWith(DRAG_DATA_CONFIG.dataType, ItemType.Potion);
    });

    it('should not set data on dragstart when disabled', () => {
        hostComponent.item = {
            ...hostComponent.item,
            stock: 0,
        };
        fixture.detectChanges();

        const dataTransfer = jasmine.createSpyObj('DataTransfer', ['setData']);

        // Create a custom event instead of using the DragEvent constructor
        const dragEvent = new CustomEvent('dragstart');
        Object.defineProperty(dragEvent, 'dataTransfer', {
            value: dataTransfer,
        });

        const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
        draggableElement.triggerEventHandler('dragstart', dragEvent);

        expect(dataTransfer.setData).not.toHaveBeenCalled();
    });

    it('should not set data on dragstart when dataTransfer is null', () => {
        // Create a custom event with null dataTransfer
        const dragEvent = new CustomEvent('dragstart');
        Object.defineProperty(dragEvent, 'dataTransfer', {
            value: null,
        });

        const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));

        // This should not throw an error
        expect(() => {
            draggableElement.triggerEventHandler('dragstart', dragEvent);
        }).not.toThrow();
    });

    it('should update when item input changes', () => {
        hostComponent.item = {
            stock: 3,
            type: ItemType.Trap,
        };
        fixture.detectChanges();

        expect(component.item()).toEqual(hostComponent.item);
        expect(component.itemImageUrl()).toBe(ITEM_IMAGES_PATHS[ItemType.Trap]);
        expect(component.itemLabel()).toBe(ITEM_LABELS[ItemType.Trap]);

        const img = fixture.debugElement.query(By.css('img'));
        expect(img.attributes['src']).toBe(ITEM_IMAGES_PATHS[ItemType.Trap]);
        expect(img.attributes['alt']).toBe(ITEM_LABELS[ItemType.Trap]);
    });

    // New tests for tooltip functionality
    describe('Tooltip Functionality', () => {
        it('should show tooltip after delay on mouseenter', fakeAsync(() => {
            // Initially, tooltip should not be visible
            expect(component.showTooltip()).toBeFalse();

            // Trigger mouseenter event
            const element = fixture.debugElement.query(By.css('.draggable-item'));
            element.triggerEventHandler('mouseenter', {});

            // Tooltip should not be visible immediately
            expect(component.showTooltip()).toBeFalse();

            // Fast-forward time to trigger the timeout
            tick(TOOLTIP_DELAY);
            fixture.detectChanges();

            // Now tooltip should be visible
            expect(component.showTooltip()).toBeTrue();

            // Tooltip content should be shown
            const tooltip = fixture.debugElement.query(By.css('.item-tooltip'));
            expect(tooltip).toBeTruthy();
            expect(tooltip.query(By.css('.tooltip-title')).nativeElement.textContent).toBe(ITEM_LABELS[ItemType.Potion]);
            expect(tooltip.query(By.css('.tooltip-description')).nativeElement.textContent).toBe(ITEM_DESCRIPTIONS[ItemType.Potion]);
        }));

        it('should hide tooltip on mouseleave', fakeAsync(() => {
            // First show the tooltip
            const element = fixture.debugElement.query(By.css('.draggable-item'));
            element.triggerEventHandler('mouseenter', {});
            tick(TOOLTIP_DELAY);
            fixture.detectChanges();
            expect(component.showTooltip()).toBeTrue();

            // Now trigger mouseleave
            element.triggerEventHandler('mouseleave', {});
            fixture.detectChanges();

            // Tooltip should be hidden immediately
            expect(component.showTooltip()).toBeFalse();

            // No tooltip element should be in the DOM
            const tooltip = fixture.debugElement.query(By.css('.item-tooltip'));
            expect(tooltip).toBeFalsy();
        }));

        it('should clear timeout if mouse leaves before tooltip appears', fakeAsync(() => {
            // Spy on setTimeout and clearTimeout
            spyOn(window, 'setTimeout').and.callThrough();
            spyOn(window, 'clearTimeout').and.callThrough();

            // Trigger mouseenter event
            const element = fixture.debugElement.query(By.css('.draggable-item'));
            element.triggerEventHandler('mouseenter', {});

            // Verify setTimeout was called
            expect(window.setTimeout).toHaveBeenCalled();

            // Leave before tooltip appears
            element.triggerEventHandler('mouseleave', {});

            // Verify clearTimeout was called
            expect(window.clearTimeout).toHaveBeenCalled();

            // Fast-forward time - tooltip should NOT appear
            tick(TOOLTIP_DELAY);
            fixture.detectChanges();

            // Tooltip should still be hidden
            expect(component.showTooltip()).toBeFalse();
        }));

        it('should clean up timeout on component destruction', () => {
            // Set a fake timeout ID to component
            (component as any).tooltipTimeoutId = TEST_TIMEOUT_ID;

            // Spy on clearTimeout
            spyOn(window, 'clearTimeout');

            // Destroy component
            component.ngOnDestroy();

            // Verify clearTimeout was called with the correct ID
            expect(window.clearTimeout).toHaveBeenCalledWith(TEST_TIMEOUT_ID);
        });
    });
});
*/
