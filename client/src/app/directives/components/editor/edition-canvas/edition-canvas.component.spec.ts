import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditionCanvasComponent } from './edition-canvas.component';

describe('EditionCanvasComponent', () => {
    let component: EditionCanvasComponent;
    let fixture: ComponentFixture<EditionCanvasComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [EditionCanvasComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(EditionCanvasComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
