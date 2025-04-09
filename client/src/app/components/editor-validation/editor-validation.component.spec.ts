// import { signal } from '@angular/core';
// import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { By } from '@angular/platform-browser';
// import { VALIDATION_TIMING } from '@app/constants/network-socket.constants';
// import { ValidationResult } from '@app/interfaces/validation.interface';
// import { GameValidationService } from '@app/services/game-validation.service';
// import { EditorValidationComponent } from './editor-validation.component';

// describe('EditorValidationComponent', () => {
//     let component: EditorValidationComponent;
//     let fixture: ComponentFixture<EditorValidationComponent>;
//     let validationServiceMock: jasmine.SpyObj<GameValidationService>;

//     beforeEach(async () => {
//         validationServiceMock = jasmine.createSpyObj('GameValidationService', ['validate'], {
//             currentValidation: signal<ValidationResult | null>({
//                 isValid: false,
//                 errors: ['Test error'],
//             }),
//         });

//         await TestBed.configureTestingModule({
//             imports: [EditorValidationComponent],
//             providers: [{ provide: GameValidationService, useValue: validationServiceMock }],
//         }).compileComponents();

//         fixture = TestBed.createComponent(EditorValidationComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should call validate on init', () => {
//         expect(validationServiceMock.validate).toHaveBeenCalled();
//     });

//     it('should call validate after debounce time when onValidationUpdate is called', fakeAsync(() => {
//         validationServiceMock.validate.calls.reset();

//         component['onValidationUpdate']();
//         expect(validationServiceMock.validate).not.toHaveBeenCalled();

//         tick(VALIDATION_TIMING.debounceTimeMs);
//         expect(validationServiceMock.validate).toHaveBeenCalled();
//     }));

//     it('should display success message when validation is valid', () => {
//         // Update validation result to valid
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         (validationServiceMock.currentValidation as any).set({
//             isValid: true,
//             errors: [],
//         });
//         fixture.detectChanges();

//         const successElement = fixture.debugElement.query(By.css('.success-message'));
//         expect(successElement).toBeTruthy();
//         expect(successElement.nativeElement.textContent).toContain('Validations réussies');
//     });

//     it('should display error messages when validation fails', () => {
//         // Update validation result to invalid
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         (validationServiceMock.currentValidation as any).set({
//             isValid: false,
//             errors: ['Error 1', 'Error 2'],
//         });
//         fixture.detectChanges();

//         const errorListElement = fixture.debugElement.query(By.css('.error-list'));
//         expect(errorListElement).toBeTruthy();

//         const errorItems = fixture.debugElement.queryAll(By.css('li'));
//         expect(errorItems.length).toBe(2);
//         expect(errorItems[0].nativeElement.textContent).toContain('Error 1');
//         expect(errorItems[1].nativeElement.textContent).toContain('Error 2');
//     });

//     it('should not display any messages when there are no validation results', () => {
//         // Update validation result to empty
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         (validationServiceMock.currentValidation as any).set({
//             isValid: false,
//             errors: [],
//         });
//         fixture.detectChanges();

//         const validationMessages = fixture.debugElement.query(By.css('.validation-messages'));
//         expect(validationMessages).toBeFalsy();
//     });
// });
