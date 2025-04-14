/* eslint-disable @typescript-eslint/no-explicit-any */
import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DRAG_DATA_CONFIG } from '@app/constants/canvas-core.constants';
import { ITEM_DESCRIPTIONS, ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { ContainerItem } from '@app/interfaces/game/item.interface';
import { ItemType } from '@common/enums/item.enum';
import { DraggableItemComponent } from './draggable-item.component';

fdescribe('DraggableItemComponent', () => {
    let component: DraggableItemComponent;
    let fixture: ComponentFixture<DraggableItemComponent>;
    let mockItem: ContainerItem;
    // const TOOLTIP_DELAY = 500;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [DraggableItemComponent],
            providers: [provideZoneChangeDetection({ eventCoalescing: false })],
        }).compileComponents();

        mockItem = {
            type: ItemType.Potion,
            stock: 5,
        };

        fixture = TestBed.createComponent(DraggableItemComponent);
        component = fixture.componentInstance;

        // Set the input using the component's property
        Object.defineProperty(component, 'item', {
            get: () => () => mockItem,
        });

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should compute correct item image URL', () => {
        expect(component.itemImageUrl()).toBe(ITEM_IMAGES_PATHS[mockItem.type]);
    });

    it('should compute correct item label', () => {
        expect(component.itemLabel()).toBe(ITEM_LABELS[mockItem.type]);
    });

    // it('should compute correct item description', () => {
    //     expect(component.itemDescription()).toBe(ITEM_DESCRIPTIONS[mockItem.type]);
    // });

    it('should compute correct tooltip content', () => {
        const expectedContent = `${ITEM_LABELS[mockItem.type]}\n${ITEM_DESCRIPTIONS[mockItem.type]}`;
        expect(component.tooltipContent()).toBe(expectedContent);
    });

    it('should not be disabled when stock is greater than 0', () => {
        expect(component.isDisabled()).toBeFalse();
    });

    it('should be disabled when stock is 0', () => {
        // Create a new fixture with stock = 0
        fixture = TestBed.createComponent(DraggableItemComponent);
        component = fixture.componentInstance;

        mockItem = {
            type: ItemType.Potion,
            stock: 0,
        };

        // Set the input using the component's property
        Object.defineProperty(component, 'item', {
            get: () => () => mockItem,
        });

        fixture.detectChanges();

        expect(component.isDisabled()).toBeTrue();
    });

    it('should set correct draggable attribute based on disabled state', () => {
        // Test enabled state
        const element = fixture.nativeElement.querySelector('.draggable-item');
        expect(element.getAttribute('draggable')).toBe('true');
        expect(element.getAttribute('aria-disabled')).toBe('false');

        // Test disabled state
        fixture = TestBed.createComponent(DraggableItemComponent);
        component = fixture.componentInstance;

        mockItem = {
            type: ItemType.Potion,
            stock: 0,
        };

        // Set the input using the component's property
        Object.defineProperty(component, 'item', {
            get: () => () => mockItem,
        });

        fixture.detectChanges();

        const disabledElement = fixture.nativeElement.querySelector('.draggable-item');
        expect(disabledElement.getAttribute('draggable')).toBe('false');
        expect(disabledElement.getAttribute('aria-disabled')).toBe('true');
    });

    it('should set correct aria-label for accessibility', () => {
        const element = fixture.nativeElement.querySelector('.draggable-item');
        expect(element.getAttribute('aria-label')).toBe(`Drag ${ITEM_LABELS[mockItem.type]}`);
    });

    it('should set drag data on dragstart event when not disabled', () => {
        const dragEvent = new DragEvent('dragstart');
        Object.defineProperty(dragEvent, 'dataTransfer', {
            value: {
                setData: jasmine.createSpy('setData'),
            },
        });

        component.onDragStart(dragEvent);

        expect(dragEvent.dataTransfer?.setData).toHaveBeenCalledWith(DRAG_DATA_CONFIG.dataType, mockItem.type);
    });

    it('should not set drag data on dragstart event when disabled', () => {
        // Create a new fixture with stock = 0
        fixture = TestBed.createComponent(DraggableItemComponent);
        component = fixture.componentInstance;

        mockItem = {
            type: ItemType.Potion,
            stock: 0,
        };

        // Set the input using the component's property
        Object.defineProperty(component, 'item', {
            get: () => () => mockItem,
        });

        fixture.detectChanges();

        const dragEvent = new DragEvent('dragstart');
        Object.defineProperty(dragEvent, 'dataTransfer', {
            value: {
                setData: jasmine.createSpy('setData'),
            },
        });

        component.onDragStart(dragEvent);

        expect(dragEvent.dataTransfer?.setData).not.toHaveBeenCalled();
    });

    // it('should show tooltip after delay on mouseenter', fakeAsync(() => {
    //     expect(component.showTooltip()).toBeFalse();

    //     component.showItemTooltip();
    //     expect(component.showTooltip()).toBeFalse();

    //     tick(TOOLTIP_DELAY);
    //     expect(component.showTooltip()).toBeTrue();
    // }));

    // it('should hide tooltip on mouseleave', fakeAsync(() => {
    //     component.showItemTooltip();
    //     tick(TOOLTIP_DELAY);
    //     expect(component.showTooltip()).toBeTrue();

    //     component.hideItemTooltip();
    //     expect(component.showTooltip()).toBeFalse();
    // }));

    // it('should clear tooltip timeout on mouseleave', fakeAsync(() => {
    //     const clearTimeoutSpy = spyOn(window, 'clearTimeout');

    //     component.showItemTooltip();
    //     tick(TOOLTIP_DELAY);
    //     component.hideItemTooltip();

    //     expect(clearTimeoutSpy).toHaveBeenCalled();
    // }));

    // it('should clear tooltip timeout on destroy', fakeAsync(() => {
    //     // Set up the spy before calling ngOnDestroy
    //     const clearTimeoutSpy = spyOn(window, 'clearTimeout');

    //     // Show the tooltip first to set up the timeout
    //     component.showItemTooltip();
    //     tick(TOOLTIP_DELAY);

    //     // Now destroy the component
    //     component.ngOnDestroy();

    //     expect(clearTimeoutSpy).toHaveBeenCalled();
    // }));

    // it('should render tooltip when showTooltip is true', fakeAsync(() => {
    //     component.showItemTooltip();
    //     tick(TOOLTIP_DELAY);
    //     fixture.detectChanges();

    //     const tooltip = fixture.nativeElement.querySelector('.item-tooltip');
    //     expect(tooltip).toBeTruthy();
    //     expect(tooltip.querySelector('.tooltip-title').textContent).toBe(ITEM_LABELS[mockItem.type]);
    //     expect(tooltip.querySelector('.tooltip-description').textContent).toBe(ITEM_DESCRIPTIONS[mockItem.type]);
    // }));

    it('should not render tooltip when showTooltip is false', () => {
        const tooltip = fixture.nativeElement.querySelector('.item-tooltip');
        expect(tooltip).toBeFalsy();
    });

    it('should render correct image with alt text', () => {
        const img = fixture.nativeElement.querySelector('img');
        expect(img.getAttribute('src')).toBe(ITEM_IMAGES_PATHS[mockItem.type]);
        expect(img.getAttribute('alt')).toBe(ITEM_LABELS[mockItem.type]);
    });
});
