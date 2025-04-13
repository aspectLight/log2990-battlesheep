// import { Component } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { By } from '@angular/platform-browser';
// import { ErrorMessageComponent } from './error-message.component';

// @Component({
//     template: '<app-error-message [message]="errorMessage"></app-error-message>',
//     imports: [ErrorMessageComponent],
//     standalone: true,
// })
// class TestHostComponent {
//     errorMessage: string | undefined;
// }

// describe('ErrorMessageComponent', () => {
//     let hostComponent: TestHostComponent;
//     let component: ErrorMessageComponent;
//     let fixture: ComponentFixture<TestHostComponent>;

//     beforeEach(async () => {
//         await TestBed.configureTestingModule({
//             imports: [TestHostComponent],
//         }).compileComponents();

//         fixture = TestBed.createComponent(TestHostComponent);
//         hostComponent = fixture.componentInstance;
//         component = fixture.debugElement.children[0].componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should receive message input with default value', () => {
//         expect(component.message()).toBeUndefined();
//     });

//     it('should not display error message when message is undefined', () => {
//         const errorIcon = fixture.debugElement.query(By.css('.error-message__icon'));
//         const errorText = fixture.debugElement.query(By.css('.error-message__text'));

//         expect(errorIcon).toBeFalsy();
//         expect(errorText).toBeFalsy();
//     });

//     it('should not display error message when message is empty string', () => {
//         hostComponent.errorMessage = '';
//         fixture.detectChanges();

//         const errorIcon = fixture.debugElement.query(By.css('.error-message__icon'));
//         const errorText = fixture.debugElement.query(By.css('.error-message__text'));

//         expect(errorIcon).toBeFalsy();
//         expect(errorText).toBeFalsy();
//     });

//     it('should display error message when message is provided', () => {
//         const testMessage = 'Test error message';
//         hostComponent.errorMessage = testMessage;
//         fixture.detectChanges();

//         const errorIcon = fixture.debugElement.query(By.css('.error-message__icon'));
//         const errorText = fixture.debugElement.query(By.css('.error-message__text'));

//         expect(errorIcon).toBeTruthy();
//         expect(errorText).toBeTruthy();
//         expect(errorText.nativeElement.textContent).toBe(testMessage);
//     });

//     it('should update when message input changes', () => {
//         // Initially no message
//         expect(fixture.debugElement.query(By.css('.error-message__text'))).toBeFalsy();

//         // Set message
//         const testMessage = 'Test error message';
//         hostComponent.errorMessage = testMessage;
//         fixture.detectChanges();

//         expect(fixture.debugElement.query(By.css('.error-message__text')).nativeElement.textContent).toBe(testMessage);

//         // Change message
//         const updatedMessage = 'Updated error message';
//         hostComponent.errorMessage = updatedMessage;
//         fixture.detectChanges();

//         expect(fixture.debugElement.query(By.css('.error-message__text')).nativeElement.textContent).toBe(updatedMessage);

//         // Clear message
//         hostComponent.errorMessage = undefined;
//         fixture.detectChanges();

//         expect(fixture.debugElement.query(By.css('.error-message__text'))).toBeFalsy();
//     });
// });
