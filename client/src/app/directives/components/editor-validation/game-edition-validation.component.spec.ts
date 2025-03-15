import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditorValidationComponent } from './editor-validation.component';

describe('GameEditionValidationComponent', () => {
    let component: EditorValidationComponent;
    let fixture: ComponentFixture<EditorValidationComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [EditorValidationComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(EditorValidationComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
