import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AttributeToggleButtonsComponent } from './attribute-toggle-buttons.component';

describe('AttributeToggleButtonsComponent', () => {
    let component: AttributeToggleButtonsComponent;
    let fixture: ComponentFixture<AttributeToggleButtonsComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AttributeToggleButtonsComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
