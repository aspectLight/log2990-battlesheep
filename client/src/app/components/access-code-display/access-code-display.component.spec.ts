import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccessCodeDisplayComponent } from './access-code-display.component';

describe('AccessCodeDisplayComponent', () => {
    let component: AccessCodeDisplayComponent;
    let fixture: ComponentFixture<AccessCodeDisplayComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AccessCodeDisplayComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(AccessCodeDisplayComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
