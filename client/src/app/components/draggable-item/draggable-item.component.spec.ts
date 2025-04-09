// import { Component } from '@angular/core';
// import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { By } from '@angular/platform-browser';
// import { DRAG_DATA_CONFIG } from '@app/constants/canvas-core.constants';
// import { ITEM_DESCRIPTIONS, ITEM_LABELS } from '@app/constants/game-board-editor.constants';
// import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
// import { ContainerItem } from '@app/interfaces/game.interface';
// import { ItemType } from '@common/enums/item.enum';
// import { DraggableItemComponent } from './draggable-item.component';

// // Créer un composant hôte pour tester le composant avec les inputs requis
// @Component({
//     template: '<app-draggable-item [item]="item"></app-draggable-item>',
//     imports: [DraggableItemComponent],
//     standalone: true,
// })
// class TestHostComponent {
//     item: ContainerItem = {
//         stock: 5,
//         type: ItemType.Potion,
//     };
// }

// describe('DraggableItemComponent', () => {
//     let hostComponent: TestHostComponent;
//     let component: DraggableItemComponent;
//     let fixture: ComponentFixture<TestHostComponent>;

//     beforeEach(async () => {
//         await TestBed.configureTestingModule({
//             imports: [TestHostComponent],
//         }).compileComponents();

//         fixture = TestBed.createComponent(TestHostComponent);
//         hostComponent = fixture.componentInstance;
//         component = fixture.debugElement.children[0].componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should receive item input', () => {
//         expect(component.item()).toEqual(hostComponent.item);
//     });

//     it('should compute itemImageUrl based on item type', () => {
//         expect(component.itemImageUrl()).toBe(ITEM_IMAGES_PATHS[ItemType.Potion]);
//     });

//     it('should compute itemLabel based on item type', () => {
//         expect(component.itemLabel()).toBe(ITEM_LABELS[ItemType.Potion]);
//     });

//     it('should compute isDisabled as false when stock > 0', () => {
//         expect(component.isDisabled()).toBeFalse();
//     });

//     it('should compute isDisabled as true when stock = 0', () => {
//         hostComponent.item = {
//             ...hostComponent.item,
//             stock: 0,
//         };
//         fixture.detectChanges();

//         expect(component.isDisabled()).toBeTrue();
//     });

//     it('should set draggable attribute based on isDisabled', () => {
//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         expect(draggableElement.attributes['draggable']).toBe('true');

//         hostComponent.item = {
//             ...hostComponent.item,
//             stock: 0,
//         };
//         fixture.detectChanges();

//         expect(draggableElement.attributes['draggable']).toBe('false');
//     });

//     it('should set aria-disabled attribute based on isDisabled', () => {
//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         expect(draggableElement.attributes['aria-disabled']).toBe('false');

//         hostComponent.item = {
//             ...hostComponent.item,
//             stock: 0,
//         };
//         fixture.detectChanges();

//         expect(draggableElement.attributes['aria-disabled']).toBe('true');
//     });

//     it('should add disabled class when isDisabled is true', () => {
//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         expect(draggableElement.classes['disabled']).toBeFalsy();

//         hostComponent.item = {
//             ...hostComponent.item,
//             stock: 0,
//         };
//         fixture.detectChanges();

//         expect(draggableElement.classes['disabled']).toBeTrue();
//     });

//     it('should set aria-label with the item label', () => {
//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         expect(draggableElement.attributes['aria-label']).toBe('Drag ' + ITEM_LABELS[ItemType.Potion]);
//     });

//     it('should render image with correct src and alt attributes', () => {
//         const img = fixture.debugElement.query(By.css('img'));
//         expect(img.attributes['src']).toBe(ITEM_IMAGES_PATHS[ItemType.Potion]);
//         expect(img.attributes['alt']).toBe(ITEM_LABELS[ItemType.Potion]);
//         expect(img.attributes['title']).toBe(ITEM_LABELS[ItemType.Potion]);
//     });

//     it('should handle dragstart event when not disabled', () => {
//         const dataTransfer = jasmine.createSpyObj('DataTransfer', ['setData']);

//         // Create a custom event instead of using the DragEvent constructor
//         const dragEvent = new CustomEvent('dragstart');
//         Object.defineProperty(dragEvent, 'dataTransfer', {
//             value: dataTransfer,
//         });

//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         draggableElement.triggerEventHandler('dragstart', dragEvent);

//         expect(dataTransfer.setData).toHaveBeenCalledWith(DRAG_DATA_CONFIG.dataType, ItemType.Potion);
//     });

//     it('should not set data on dragstart when disabled', () => {
//         hostComponent.item = {
//             ...hostComponent.item,
//             stock: 0,
//         };
//         fixture.detectChanges();

//         const dataTransfer = jasmine.createSpyObj('DataTransfer', ['setData']);

//         // Create a custom event instead of using the DragEvent constructor
//         const dragEvent = new CustomEvent('dragstart');
//         Object.defineProperty(dragEvent, 'dataTransfer', {
//             value: dataTransfer,
//         });

//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         draggableElement.triggerEventHandler('dragstart', dragEvent);

//         expect(dataTransfer.setData).not.toHaveBeenCalled();
//     });

//     it('should not set data on dragstart when dataTransfer is null', () => {
//         // Create a custom event with null dataTransfer
//         const dragEvent = new CustomEvent('dragstart');
//         Object.defineProperty(dragEvent, 'dataTransfer', {
//             value: null,
//         });

//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));

//         // This should not throw an error
//         expect(() => {
//             draggableElement.triggerEventHandler('dragstart', dragEvent);
//         }).not.toThrow();
//     });

//     it('should update when item input changes', () => {
//         hostComponent.item = {
//             stock: 3,
//             type: ItemType.Trap,
//         };
//         fixture.detectChanges();

//         expect(component.item()).toEqual(hostComponent.item);
//         expect(component.itemImageUrl()).toBe(ITEM_IMAGES_PATHS[ItemType.Trap]);
//         expect(component.itemLabel()).toBe(ITEM_LABELS[ItemType.Trap]);

//         const img = fixture.debugElement.query(By.css('img'));
//         expect(img.attributes['src']).toBe(ITEM_IMAGES_PATHS[ItemType.Trap]);
//         expect(img.attributes['alt']).toBe(ITEM_LABELS[ItemType.Trap]);
//     });

//     it('should set tooltipPosition when mouse enters', () => {
//         const mouseEvent = new MouseEvent('mouseenter', {
//             clientX: 100,
//             clientY: 200,
//         });

//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         draggableElement.triggerEventHandler('mouseenter', mouseEvent);

//         expect(component.tooltipPosition()).toEqual({ x: 100, y: 200 });
//     });

//     it('should update tooltipPosition on mousemove when tooltip is visible', fakeAsync(() => {
//         // First show the tooltip
//         const mouseEnterEvent = new MouseEvent('mouseenter', {
//             clientX: 100,
//             clientY: 200,
//         });

//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         draggableElement.triggerEventHandler('mouseenter', mouseEnterEvent);

//         // Fast-forward time to show tooltip
//         tick(component['tooltipDelay']);
//         fixture.detectChanges();

//         expect(component.showTooltip()).toBeTrue();

//         // Now move the mouse
//         const mouseMoveEvent = new MouseEvent('mousemove', {
//             clientX: 150,
//             clientY: 250,
//         });

//         draggableElement.triggerEventHandler('mousemove', mouseMoveEvent);
//         fixture.detectChanges();

//         expect(component.tooltipPosition()).toEqual({ x: 150, y: 250 });
//     }));

//     it('should show tooltip after delay on mouseenter', fakeAsync(() => {
//         const mouseEvent = new MouseEvent('mouseenter', {
//             clientX: 100,
//             clientY: 200,
//         });

//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         draggableElement.triggerEventHandler('mouseenter', mouseEvent);

//         expect(component.showTooltip()).toBeFalse();

//         tick(component['tooltipDelay']);
//         fixture.detectChanges();

//         expect(component.showTooltip()).toBeTrue();
//     }));

//     it('should hide tooltip on mouseleave', fakeAsync(() => {
//         // First show the tooltip
//         const mouseEnterEvent = new MouseEvent('mouseenter', {
//             clientX: 100,
//             clientY: 200,
//         });

//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         draggableElement.triggerEventHandler('mouseenter', mouseEnterEvent);

//         tick(component['tooltipDelay']);
//         fixture.detectChanges();

//         expect(component.showTooltip()).toBeTrue();

//         // Now leave
//         draggableElement.triggerEventHandler('mouseleave', new MouseEvent('mouseleave'));
//         fixture.detectChanges();

//         expect(component.showTooltip()).toBeFalse();
//     }));

//     it('should position tooltip correctly in DOM when visible', fakeAsync(() => {
//         const mouseEvent = new MouseEvent('mouseenter', {
//             clientX: 100,
//             clientY: 200,
//         });

//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         draggableElement.triggerEventHandler('mouseenter', mouseEvent);

//         tick(component['tooltipDelay']);
//         fixture.detectChanges();

//         const tooltip = fixture.debugElement.query(By.css('.item-tooltip'));
//         expect(tooltip).toBeTruthy();
//         expect(tooltip.styles.left).toBe('100px');
//         expect(tooltip.styles.top).toBe('200px');
//     }));

//     it('should display correct content in tooltip', fakeAsync(() => {
//         const mouseEvent = new MouseEvent('mouseenter', {
//             clientX: 100,
//             clientY: 200,
//         });

//         const draggableElement = fixture.debugElement.query(By.css('.draggable-item'));
//         draggableElement.triggerEventHandler('mouseenter', mouseEvent);

//         tick(component['tooltipDelay']);
//         fixture.detectChanges();

//         const tooltip = fixture.debugElement.query(By.css('.item-tooltip'));
//         const titleElement = tooltip.query(By.css('.tooltip-title'));
//         const descriptionElement = tooltip.query(By.css('.tooltip-description'));

//         expect(titleElement.nativeElement.textContent).toBe(ITEM_LABELS[ItemType.Potion]);
//         expect(descriptionElement.nativeElement.textContent).toBe(ITEM_DESCRIPTIONS[ItemType.Potion]);
//     }));
// });
