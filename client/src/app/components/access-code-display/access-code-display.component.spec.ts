// import { DestroyRef } from '@angular/core';
// import { ComponentFixture, TestBed, fakeAsync } from '@angular/core/testing';
// import { LobbyFacadeService } from '@app/services/lobby-facade.service';
// import { AccessCodeDisplayComponent } from './access-code-display.component';

// const TIMEOUT_ID = 123;

// describe('AccessCodeDisplayComponent', () => {
//     let component: AccessCodeDisplayComponent;
//     let fixture: ComponentFixture<AccessCodeDisplayComponent>;
//     let destroyCallback: (() => void) | null = null;

//     beforeEach(() => {
//         const lobbyFacadeMock = {
//             roomId: () => '1234',
//             isHost: () => true,
//         };

//         TestBed.configureTestingModule({
//             imports: [AccessCodeDisplayComponent],
//             providers: [
//                 { provide: LobbyFacadeService, useValue: lobbyFacadeMock },
//                 {
//                     provide: DestroyRef,
//                     useValue: {
//                         onDestroy: (fn: () => void) => {
//                             destroyCallback = fn;
//                         },
//                     },
//                 },
//             ],
//         });

//         spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());

//         fixture = TestBed.createComponent(AccessCodeDisplayComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should get access code from lobby facade', () => {
//         expect(component.accessCode()).toBe('1234');
//     });

//     it('should check if user is host', () => {
//         expect(component.isHost()).toBe(true);
//     });

//     it('should split access code into digits when host', () => {
//         expect(component.getAccessCodeDigits()).toEqual(['1', '2', '3', '4']);
//     });

//     it('should copy access code to clipboard', () => {
//         component.copyToClipboard();
//         expect(navigator.clipboard.writeText).toHaveBeenCalledWith('1234');
//     });

//     it('should set isCopied to true when copying to clipboard', () => {
//         expect(component.isCopied()).toBe(false);
//         component.copyToClipboard();
//         expect(component.isCopied()).toBe(true);
//     });

//     it('should clear timeout on destroy', () => {
//         // Vérifier que le callback de destruction a été enregistré
//         expect(destroyCallback).toBeDefined();

//         const clearTimeoutSpy = spyOn(window, 'clearTimeout');

//         // Set a timeout ID
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         (component as any).copyFeedbackTimeoutIdSignal.set(TIMEOUT_ID);

//         // Call the destroy callback
//         if (destroyCallback) {
//             destroyCallback();
//             expect(clearTimeoutSpy).toHaveBeenCalledWith(TIMEOUT_ID);
//         }
//     });

//     it('should not clear timeout on destroy if no timeout is set', () => {
//         // Vérifier que le callback de destruction a été enregistré
//         expect(destroyCallback).toBeDefined();

//         const clearTimeoutSpy = spyOn(window, 'clearTimeout');

//         // Ensure no timeout ID is set
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         (component as any).copyFeedbackTimeoutIdSignal.set(null);

//         // Call the destroy callback
//         if (destroyCallback) {
//             destroyCallback();
//             expect(clearTimeoutSpy).not.toHaveBeenCalled();
//         }
//     });

//     it('should expose error message and hasError', () => {
//         expect(component.hasError()).toBe(false);
//         expect(component.errorMessage()).toBeNull();

//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         (component as any).errorMessageSignal.set('Test error');
//         expect(component.hasError()).toBe(true);
//         expect(component.errorMessage()).toBe('Test error');
//     });

//     it('should clear previous timeout when copying again', () => {
//         const clearTimeoutSpy = spyOn(window, 'clearTimeout');

//         // Set a timeout ID to simulate a previous copy operation
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         (component as any).copyFeedbackTimeoutIdSignal.set(TIMEOUT_ID);

//         // Copy again
//         component.copyToClipboard();

//         // Should clear the previous timeout
//         expect(clearTimeoutSpy).toHaveBeenCalledWith(TIMEOUT_ID);
//     });

//     it('should reset isCopied after timeout', fakeAsync(() => {
//         // Spy on setTimeout to capture the callback
//         const setTimeoutSpy = spyOn(window, 'setTimeout').and.callThrough();

//         // Copy to clipboard
//         component.copyToClipboard();
//         expect(component.isCopied()).toBe(true);

//         // Get the setTimeout callback
//         const timeoutCallback = setTimeoutSpy.calls.mostRecent().args[0];

//         // Execute the callback manually
//         timeoutCallback();

//         // isCopied should be reset to false
//         expect(component.isCopied()).toBe(false);

//         // copyFeedbackTimeoutIdSignal should be reset to null
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         expect((component as any).copyFeedbackTimeoutIdSignal()).toBeNull();
//     }));
// });

// // Tests spécifiques pour les conditions dans copyToClipboard et getAccessCodeDigits
// describe('AccessCodeDisplayComponent - Conditional behavior', () => {
//     let notHostComponent: AccessCodeDisplayComponent;
//     let nullCodeComponent: AccessCodeDisplayComponent;
//     let notHostFixture: ComponentFixture<AccessCodeDisplayComponent>;
//     let nullCodeFixture: ComponentFixture<AccessCodeDisplayComponent>;
//     let writeTextSpy: jasmine.Spy;

//     beforeEach(() => {
//         // Mock pour le cas où l'utilisateur n'est pas l'hôte
//         const notHostLobbyFacadeMock = {
//             roomId: () => '1234',
//             isHost: () => false,
//         };

//         // Mock pour le cas où le code est null
//         const nullCodeLobbyFacadeMock = {
//             roomId: () => null,
//             isHost: () => true,
//         };

//         // Créer un composant pour le cas où l'utilisateur n'est pas l'hôte
//         TestBed.configureTestingModule({
//             imports: [AccessCodeDisplayComponent],
//             providers: [
//                 { provide: LobbyFacadeService, useValue: notHostLobbyFacadeMock },
//                 {
//                     provide: DestroyRef,
//                     useValue: {
//                         onDestroy: () => {
//                             /* empty function */
//                         },
//                     },
//                 },
//             ],
//         });
//         notHostFixture = TestBed.createComponent(AccessCodeDisplayComponent);
//         notHostComponent = notHostFixture.componentInstance;
//         notHostFixture.detectChanges();

//         // Créer un composant pour le cas où le code est null
//         TestBed.resetTestingModule();
//         TestBed.configureTestingModule({
//             imports: [AccessCodeDisplayComponent],
//             providers: [
//                 { provide: LobbyFacadeService, useValue: nullCodeLobbyFacadeMock },
//                 {
//                     provide: DestroyRef,
//                     useValue: {
//                         onDestroy: () => {
//                             /* empty function */
//                         },
//                     },
//                 },
//             ],
//         });
//         nullCodeFixture = TestBed.createComponent(AccessCodeDisplayComponent);
//         nullCodeComponent = nullCodeFixture.componentInstance;
//         nullCodeFixture.detectChanges();

//         // Espionner writeText
//         writeTextSpy = spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());
//     });

//     it('should return empty array from getAccessCodeDigits when not host', () => {
//         expect(notHostComponent.getAccessCodeDigits()).toEqual([]);
//     });

//     it('should return empty array from getAccessCodeDigits when code is null', () => {
//         expect(nullCodeComponent.getAccessCodeDigits()).toEqual([]);
//     });

//     it('should not copy to clipboard when not host', () => {
//         notHostComponent.copyToClipboard();
//         expect(writeTextSpy).not.toHaveBeenCalled();
//     });

//     it('should not copy to clipboard when code is null', () => {
//         nullCodeComponent.copyToClipboard();
//         expect(writeTextSpy).not.toHaveBeenCalled();
//     });
// });
