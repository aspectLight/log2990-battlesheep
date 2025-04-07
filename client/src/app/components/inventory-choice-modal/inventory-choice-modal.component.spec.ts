import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InventoryChoiceModalComponent } from './inventory-choice-modal.component';

describe('InventoryChoiceModalComponent', () => {
    let component: InventoryChoiceModalComponent;
    let fixture: ComponentFixture<InventoryChoiceModalComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [InventoryChoiceModalComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(InventoryChoiceModalComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
