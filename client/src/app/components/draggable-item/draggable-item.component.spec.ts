import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DraggableItem, imageMapping } from '@app/constants/edition-view.constant';
import { DraggableItemComponent } from './draggable-item.component';

describe('DraggableItemComponent', () => {
    let component: DraggableItemComponent;
    let fixture: ComponentFixture<DraggableItemComponent>;

    const mockItem: DraggableItem = {
        name: 'Potion',
        type: 'potion',
        stock: 5,
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [DraggableItemComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(DraggableItemComponent);
        component = fixture.componentInstance;
        component.item = mockItem;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should correctly compute itemImageUrl', () => {
        const imageUrl = component.itemImageUrl;
        expect(imageUrl).toBe(imageMapping[mockItem.type]);
    });

    it('should return true for isDisabled if stock is 0', () => {
        component.item = { ...mockItem, stock: 0 };
        fixture.detectChanges();
        expect(component.isDisabled).toBeTrue();
    });

    it('should return false for isDisabled if stock is greater than 0', () => {
        component.item = mockItem;
        fixture.detectChanges();
        expect(component.isDisabled).toBeFalse();
    });

    it('should emit dragStart event on drag start', () => {
        spyOn(component.dragStart, 'emit');
        const dragEvent = new DragEvent('dragstart');
        component.onDragStart(dragEvent);

        expect(component.dragStart.emit).toHaveBeenCalledWith(mockItem.type);
    });

    it('should emit dragEnd event on drag end', () => {
        spyOn(component.dragEnd, 'emit');
        component.onDragEnd();

        expect(component.dragEnd.emit).toHaveBeenCalledWith(mockItem.type);
    });
});
