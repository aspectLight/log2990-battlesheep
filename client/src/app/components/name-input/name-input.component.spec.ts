import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { INPUT_ERROR_MESSAGES } from '@app/constants/error-messages.constant';
import { NameInputComponent } from './name-input.component';

describe('NameInputComponent', () => {
    let component: NameInputComponent;
    let fixture: ComponentFixture<NameInputComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ReactiveFormsModule, NameInputComponent, ErrorMessageComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(NameInputComponent);
        component = fixture.componentInstance;
    });

    beforeEach(() => {
        const nameMinLength = 3;
        const nameMaxLength = 15;
        component.characterForm = new FormBuilder().group({
            name: [
                '',
                [Validators.required, Validators.minLength(nameMinLength), Validators.maxLength(nameMaxLength), Validators.pattern(/^[a-zA-Z0-9]+$/)],
            ],
        });

        fixture.detectChanges();
    });

    it('should display an error message when the name is required and not filled', () => {
        const nameControl = component.characterForm.get('name');
        nameControl?.markAsTouched();
        fixture.detectChanges();

        const errorContainer = fixture.debugElement.query(By.css('.character-creation-form__error-container'));
        const errorMessage = errorContainer.query(By.css('app-error-message'));
        expect(errorMessage).toBeTruthy();
        expect(errorMessage.nativeElement.textContent).toContain(INPUT_ERROR_MESSAGES.name.required);
    });

    it('should display an error message when the name is too short', () => {
        component.characterForm.get('name')?.setValue('Jo');
        component.characterForm.get('name')?.markAsTouched();
        fixture.detectChanges();

        const errorContainer = fixture.debugElement.query(By.css('.character-creation-form__error-container'));
        const errorMessage = errorContainer.query(By.css('app-error-message'));
        expect(errorMessage).toBeTruthy();
        expect(errorMessage.nativeElement.textContent).toContain(INPUT_ERROR_MESSAGES.name.minlength);
    });

    it('should display an error message when the name is too long', () => {
        component.characterForm.get('name')?.setValue('ThisNameIsWayTooLong');
        component.characterForm.get('name')?.markAsTouched();
        fixture.detectChanges();

        const errorContainer = fixture.debugElement.query(By.css('.character-creation-form__error-container'));
        const errorMessage = errorContainer.query(By.css('app-error-message'));
        expect(errorMessage).toBeTruthy();
        expect(errorMessage.nativeElement.textContent).toContain(INPUT_ERROR_MESSAGES.name.maxlength);
    });

    it('should display an error message when the name contains invalid characters', () => {
        component.characterForm.get('name')?.setValue('Invalid!Name');
        component.characterForm.get('name')?.markAsTouched();
        fixture.detectChanges();

        const errorContainer = fixture.debugElement.query(By.css('.character-creation-form__error-container'));
        const errorMessage = errorContainer.query(By.css('app-error-message'));
        expect(errorMessage).toBeTruthy();
        expect(errorMessage.nativeElement.textContent).toContain(INPUT_ERROR_MESSAGES.name.pattern);
    });

    it('should not display any error message if the name is valid', () => {
        component.characterForm.get('name')?.setValue('ValidName123');
        component.characterForm.get('name')?.markAsTouched();
        fixture.detectChanges();

        const errorContainer = fixture.debugElement.query(By.css('.character-creation-form__error-container'));
        const errorMessage = errorContainer.query(By.css('app-error-message'));
        expect(errorMessage).toBeNull();
    });

    it('should bind the errorMessages input property', () => {
        component.errorMessages = {
            name: {
                required: 'Ce champ est obligatoire',
                minlength: 'Le nom doit contenir au moins 3 caractères',
                maxlength: 'Le nom ne doit pas dépasser 15 caractères',
                pattern: 'Le nom ne peut contenir que des lettres et des chiffres',
            },
        };

        component.characterForm.get('name')?.setValue('');
        component.characterForm.get('name')?.markAsTouched();
        fixture.detectChanges();

        const errorContainer = fixture.debugElement.query(By.css('.character-creation-form__error-container'));
        const errorMessage = errorContainer.query(By.css('app-error-message'));
        expect(errorMessage.nativeElement.textContent).toContain('Ce champ est obligatoire');
    });
});
