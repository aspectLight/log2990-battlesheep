import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DraggableItemListComponent } from './draggable-item-list.component';

describe('DraggableItemListComponent', () => {
    let component: DraggableItemListComponent;
    let fixture: ComponentFixture<DraggableItemListComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [DraggableItemListComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(DraggableItemListComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
