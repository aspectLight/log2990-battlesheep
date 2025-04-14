/* eslint-disable @typescript-eslint/no-explicit-any */
import { signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { VALIDATION_TIMING } from '@app/constants/network-socket.constants';
import { ValidationItem, ValidationResult } from '@app/interfaces/core/validation.interface';
import { GameValidationService } from '@app/services/game-validation/game-validation.service';
import { EditorValidationComponent } from './editor-validation.component';

fdescribe('EditorValidationComponent', () => {
    let component: EditorValidationComponent;
    let fixture: ComponentFixture<EditorValidationComponent>;
    let validationServiceMock: jasmine.SpyObj<GameValidationService>;

    const mockValidationItems: ValidationItem[] = [
        {
            name: 'Test Item 1',
            isValid: true,
            message: 'Test message 1',
            icon: 'check_circle',
        },
        {
            name: 'Test Item 2',
            isValid: false,
            message: 'Test message 2',
            icon: 'warning',
        },
    ];

    beforeEach(async () => {
        validationServiceMock = jasmine.createSpyObj('GameValidationService', ['validate'], {
            currentValidation: signal<ValidationResult | null>({
                isValid: false,
                errors: ['Test error'],
            }),
            validationItems: signal<ValidationItem[]>(mockValidationItems),
        });

        await TestBed.configureTestingModule({
            imports: [EditorValidationComponent],
            providers: [{ provide: GameValidationService, useValue: validationServiceMock }],
        }).compileComponents();

        fixture = TestBed.createComponent(EditorValidationComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('Initialization', () => {
        it('should call validate on init', () => {
            expect(validationServiceMock.validate).toHaveBeenCalled();
        });

        it('should use validation service to get validation items', () => {
            expect(component.validationItems()).toEqual(mockValidationItems);
        });

        it('should use validation service to get current validation', () => {
            expect(component.currentValidation()).toEqual({
                isValid: false,
                errors: ['Test error'],
            });
        });
    });

    describe('UI Rendering', () => {
        it('should display validation items', () => {
            const validationItems = fixture.debugElement.queryAll(By.css('.validation-item'));
            expect(validationItems.length).toBe(2);

            // Check first item (valid)
            const firstItem = validationItems[0];
            expect(firstItem.nativeElement.classList).toContain('valid');
            expect(firstItem.query(By.css('.item-icon')).nativeElement.textContent).toBe('check_circle');
            expect(firstItem.query(By.css('.status-icon')).nativeElement.textContent).toBe('check_circle');
            expect(firstItem.query(By.css('span')).nativeElement.textContent).toBe('Test Item 1');

            // Check second item (invalid)
            const secondItem = validationItems[1];
            expect(secondItem.nativeElement.classList).not.toContain('valid');
            expect(secondItem.query(By.css('.item-icon')).nativeElement.textContent).toBe('warning');
            expect(secondItem.query(By.css('.status-icon')).nativeElement.textContent).toBe('cancel');
            expect(secondItem.query(By.css('span')).nativeElement.textContent).toBe('Test Item 2');
        });

        it('should display success message when validation is valid', () => {
            // Update validation result to valid
            (validationServiceMock.currentValidation as any).set({
                isValid: true,
                errors: [],
            });
            fixture.detectChanges();

            const successElement = fixture.debugElement.query(By.css('.success-message'));
            expect(successElement).toBeTruthy();
            expect(successElement.nativeElement.textContent).toContain('Toutes les validations ont réussi');
        });

        it('should display helper message when validation fails', () => {
            // Update validation result to invalid
            (validationServiceMock.currentValidation as any).set({
                isValid: false,
                errors: ['Error 1', 'Error 2'],
            });
            fixture.detectChanges();

            const helperElement = fixture.debugElement.query(By.css('.validation-helper'));
            expect(helperElement).toBeTruthy();
            expect(helperElement.nativeElement.textContent).toContain('Complétez tous les éléments ci-dessus pour continuer');
        });

        it('should not display any messages when there are no validation items', () => {
            // Update validation items to empty
            (validationServiceMock.validationItems as any).set([]);
            fixture.detectChanges();

            const successMessage = fixture.debugElement.query(By.css('.success-message'));
            const helperMessage = fixture.debugElement.query(By.css('.validation-helper'));

            expect(successMessage).toBeFalsy();
            expect(helperMessage).toBeFalsy();
        });
    });

    describe('Validation Updates', () => {
        it('should call validate after debounce time when onValidationUpdate is called', fakeAsync(() => {
            validationServiceMock.validate.calls.reset();

            // Call the protected method
            (component as any).onValidationUpdate();

            // Validate should not be called immediately
            expect(validationServiceMock.validate).not.toHaveBeenCalled();

            // After debounce time, validate should be called
            tick(VALIDATION_TIMING.debounceTimeMs);
            expect(validationServiceMock.validate).toHaveBeenCalled();
        }));

        it('should not call validate multiple times during debounce period', fakeAsync(() => {
            validationServiceMock.validate.calls.reset();

            // Call the method multiple times
            (component as any).onValidationUpdate();
            tick(VALIDATION_TIMING.debounceTimeMs / 2); // Wait half the debounce time

            (component as any).onValidationUpdate(); // Reset the debounce timer

            // At this point, no validation should have occurred yet
            expect(validationServiceMock.validate).not.toHaveBeenCalled();

            // Complete the full debounce time since the last call
            tick(VALIDATION_TIMING.debounceTimeMs);

            // Now validate should be called once
            expect(validationServiceMock.validate).toHaveBeenCalledTimes(1);

            // Call again
            (component as any).onValidationUpdate();

            // No immediate change in calls
            expect(validationServiceMock.validate).toHaveBeenCalledTimes(1);

            // Wait full debounce time
            tick(VALIDATION_TIMING.debounceTimeMs);

            // Should have been called again
            expect(validationServiceMock.validate).toHaveBeenCalledTimes(2);
        }));
    });

    describe('Accessibility', () => {
        it('should provide proper aria labels for status icons', () => {
            const validStatusIcon = fixture.debugElement.queryAll(By.css('.status-icon'))[0];
            const invalidStatusIcon = fixture.debugElement.queryAll(By.css('.status-icon'))[1];

            expect(validStatusIcon.attributes['aria-label']).toBe('Valide');
            expect(invalidStatusIcon.attributes['aria-label']).toBe('Invalide');
        });

        it('should set title attribute with validation message', () => {
            const validationItems = fixture.debugElement.queryAll(By.css('.validation-item'));

            expect(validationItems[0].attributes['title']).toBe('Test message 1');
            expect(validationItems[1].attributes['title']).toBe('Test message 2');
        });
    });
});
