import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ErrorMessageComponent } from './error-message.component';

describe('ErrorMessageComponent', () => {
    let component: ErrorMessageComponent;
    let fixture: ComponentFixture<ErrorMessageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ErrorMessageComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(ErrorMessageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should display the message when input is set', () => {
        component.message = 'Test error message';
        fixture.detectChanges();
        const messageElement = fixture.nativeElement.querySelector('.error-message__text');
        expect(messageElement.textContent).toContain('Test error message');
    });

    it('should not display message when input is null', () => {
        component.message = null;
        fixture.detectChanges();
        const messageElement = fixture.nativeElement.querySelector('.error-message__text');
        expect(messageElement).toBeNull();
    });
});
