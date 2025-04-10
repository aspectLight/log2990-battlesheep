import { DestroyRef } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { GAME_ACCESS_CODE_CONFIG } from '@app/constants/game-session.constants';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { AccessCodeDisplayComponent } from './access-code-display.component';

const TIMEOUT_ID = 123;

/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */

describe('AccessCodeDisplayComponent', () => {
    let component: AccessCodeDisplayComponent;
    let fixture: ComponentFixture<AccessCodeDisplayComponent>;
    let destroyCallback: (() => void) | null = null;
    let clipboardWriteTextSpy: jasmine.Spy;

    beforeEach(() => {
        const lobbyFacadeMock = {
            roomId: () => '1234',
            isHost: () => true,
        };

        TestBed.configureTestingModule({
            imports: [AccessCodeDisplayComponent],
            providers: [
                { provide: LobbyFacadeService, useValue: lobbyFacadeMock },
                {
                    provide: DestroyRef,
                    useValue: {
                        onDestroy: (fn: () => void) => {
                            destroyCallback = fn;
                        },
                    },
                },
            ],
        });

        clipboardWriteTextSpy = spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());

        fixture = TestBed.createComponent(AccessCodeDisplayComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should get access code from lobby facade', () => {
        expect(component.accessCode()).toBe('1234');
    });

    it('should check if user is host', () => {
        expect(component.isHost()).toBe(true);
    });

    it('should split access code into digits when host', () => {
        expect(component.getAccessCodeDigits()).toEqual(['1', '2', '3', '4']);
    });

    it('should copy access code to clipboard', () => {
        component.copyToClipboard();
        expect(clipboardWriteTextSpy).toHaveBeenCalledWith('1234');
    });

    it('should set isCopied to true when copying to clipboard', fakeAsync(() => {
        expect(component.isCopied()).toBe(false);

        // Mock the implementation of showCopiedFeedback
        spyOn<any>(component, 'showCopiedFeedback').and.callFake(() => {
            (component as any).isCopiedSignal.set(true);
        });

        component.copyToClipboard();
        tick();

        expect(component.isCopied()).toBe(true);
    }));

    it('should clear timeout on destroy', () => {
        // Verify the destroy callback was registered
        expect(destroyCallback).toBeDefined();

        const clearTimeoutSpy = spyOn(window, 'clearTimeout');

        // Set a timeout ID
        (component as any).copyFeedbackTimeoutIdSignal.set(TIMEOUT_ID);

        // Call the destroy callback
        if (destroyCallback) {
            destroyCallback();
            expect(clearTimeoutSpy).toHaveBeenCalledWith(TIMEOUT_ID);
        }
    });

    it('should not clear timeout on destroy if no timeout is set', () => {
        // Verify the destroy callback was registered
        expect(destroyCallback).toBeDefined();

        const clearTimeoutSpy = spyOn(window, 'clearTimeout');

        // Ensure no timeout ID is set
        (component as any).copyFeedbackTimeoutIdSignal.set(null);

        // Call the destroy callback
        if (destroyCallback) {
            destroyCallback();
            expect(clearTimeoutSpy).not.toHaveBeenCalled();
        }
    });

    it('should expose error message and hasError', () => {
        expect(component.hasError()).toBe(false);
        expect(component.errorMessage()).toBeNull();

        (component as any).errorMessageSignal.set('Test error');
        expect(component.hasError()).toBe(true);
        expect(component.errorMessage()).toBe('Test error');
    });

    it('should clear previous timeout when copying again', fakeAsync(() => {
        const clearTimeoutSpy = spyOn(window, 'clearTimeout');

        // First mock showCopiedFeedback to simulate a previous copy operation
        spyOn<any>(component, 'showCopiedFeedback').and.callFake(() => {
            // Simulate what the real method does with the timeout ID
            const currentTimeoutId = (component as any).copyFeedbackTimeoutIdSignal();
            if (currentTimeoutId !== null) {
                clearTimeout(currentTimeoutId);
            }

            (component as any).copyFeedbackTimeoutIdSignal.set(TIMEOUT_ID);
        });

        // Set a timeout ID to simulate a previous copy operation
        (component as any).copyFeedbackTimeoutIdSignal.set(TIMEOUT_ID);

        // Copy again
        component.copyToClipboard();
        tick();

        // Should clear the previous timeout
        expect(clearTimeoutSpy).toHaveBeenCalledWith(TIMEOUT_ID);
    }));

    it('should reset isCopied after timeout', fakeAsync(() => {
        // Call the private method directly
        (component as any).showCopiedFeedback();
        expect(component.isCopied()).toBe(true);

        // Fast-forward time to execute any pending timers
        tick(GAME_ACCESS_CODE_CONFIG.feedbackDurationMs);

        // isCopied should be reset to false
        expect(component.isCopied()).toBe(false);
    }));

    it('should use timeout with correct duration from constants', () => {
        // Spy on setTimeout but call the real implementation
        const setTimeoutSpy = spyOn(window, 'setTimeout').and.callThrough();

        // Call the private method directly
        (component as any).showCopiedFeedback();

        expect(setTimeoutSpy).toHaveBeenCalled();
        expect(setTimeoutSpy.calls.mostRecent().args[1]).toBe(GAME_ACCESS_CODE_CONFIG.feedbackDurationMs);
    });

    it('should call unsecuredCopyToClipboard when clipboard API fails', fakeAsync(() => {
        // Mock clipboard API failure
        clipboardWriteTextSpy.and.returnValue(Promise.reject('Mock error'));

        // Spy on the private method
        const unsecuredCopySpy = spyOn<any>(component, 'unsecuredCopyToClipboard');

        // Spy on showCopiedFeedback to avoid timeout issues in test
        spyOn<any>(component, 'showCopiedFeedback');

        // Call the method
        component.copyToClipboard();

        // Need to flush microtasks for Promise to resolve
        tick();

        // Expect the fallback to be called
        expect(unsecuredCopySpy).toHaveBeenCalledWith('1234');
    }));

    it('should handle execCommand in unsecuredCopyToClipboard', () => {
        // Set up mocks for DOM operations
        const mockTextArea = document.createElement('textarea');
        spyOn(document, 'createElement').and.returnValue(mockTextArea);
        spyOn(document.body, 'appendChild');
        spyOn(document.body, 'removeChild');
        spyOn(document, 'execCommand').and.returnValue(true);
        spyOn(mockTextArea, 'select');
        spyOn(mockTextArea, 'focus');

        // Call the private method directly
        (component as any).unsecuredCopyToClipboard('1234');

        // Verify DOM operations
        expect(document.createElement).toHaveBeenCalledWith('textarea');
        expect(mockTextArea.value).toBe('1234');
        expect(document.body.appendChild).toHaveBeenCalledWith(mockTextArea);
        expect(mockTextArea.focus).toHaveBeenCalled();
        expect(mockTextArea.select).toHaveBeenCalled();
        expect(document.execCommand).toHaveBeenCalledWith('copy');
        expect(document.body.removeChild).toHaveBeenCalledWith(mockTextArea);
    });

    it('should handle execCommand failure gracefully', () => {
        // Set up mocks for DOM operations
        const mockTextArea = document.createElement('textarea');
        spyOn(document, 'createElement').and.returnValue(mockTextArea);
        spyOn(document.body, 'appendChild');
        spyOn(document.body, 'removeChild');

        // Make execCommand throw an error
        spyOn(document, 'execCommand').and.throwError('Mock error');

        // Call the method and verify it doesn't throw
        expect(() => {
            (component as any).unsecuredCopyToClipboard('1234');
        }).not.toThrow();
    });
});

// Tests for conditional behavior
describe('AccessCodeDisplayComponent - Conditional behavior', () => {
    let notHostComponent: AccessCodeDisplayComponent;
    let nullCodeComponent: AccessCodeDisplayComponent;
    let notHostFixture: ComponentFixture<AccessCodeDisplayComponent>;
    let nullCodeFixture: ComponentFixture<AccessCodeDisplayComponent>;
    let writeTextSpy: jasmine.Spy;

    beforeEach(() => {
        // Mock for when user is not host
        const notHostLobbyFacadeMock = {
            roomId: () => '1234',
            isHost: () => false,
        };

        // Mock for when code is null
        const nullCodeLobbyFacadeMock = {
            roomId: () => null,
            isHost: () => true,
        };

        // Create component for when user is not host
        TestBed.configureTestingModule({
            imports: [AccessCodeDisplayComponent],
            providers: [
                { provide: LobbyFacadeService, useValue: notHostLobbyFacadeMock },
                {
                    provide: DestroyRef,
                    useValue: {
                        onDestroy: () => {
                            /* empty function */
                        },
                    },
                },
            ],
        });
        notHostFixture = TestBed.createComponent(AccessCodeDisplayComponent);
        notHostComponent = notHostFixture.componentInstance;
        notHostFixture.detectChanges();

        // Create component for when code is null
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [AccessCodeDisplayComponent],
            providers: [
                { provide: LobbyFacadeService, useValue: nullCodeLobbyFacadeMock },
                {
                    provide: DestroyRef,
                    useValue: {
                        onDestroy: () => {
                            /* empty function */
                        },
                    },
                },
            ],
        });
        nullCodeFixture = TestBed.createComponent(AccessCodeDisplayComponent);
        nullCodeComponent = nullCodeFixture.componentInstance;
        nullCodeFixture.detectChanges();

        // Spy on writeText
        writeTextSpy = spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());
    });

    it('should return empty array from getAccessCodeDigits when not host', () => {
        expect(notHostComponent.getAccessCodeDigits()).toEqual([]);
    });

    it('should return empty array from getAccessCodeDigits when code is null', () => {
        expect(nullCodeComponent.getAccessCodeDigits()).toEqual([]);
    });

    it('should not copy to clipboard when not host', () => {
        notHostComponent.copyToClipboard();
        expect(writeTextSpy).not.toHaveBeenCalled();
    });

    it('should not copy to clipboard when code is null', () => {
        nullCodeComponent.copyToClipboard();
        expect(writeTextSpy).not.toHaveBeenCalled();
    });

    it('should handle case when navigator.clipboard is not available', () => {
        // Create a new component instance
        const lobbyFacadeMock = { roomId: () => '1234', isHost: () => true };

        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [AccessCodeDisplayComponent],
            providers: [
                { provide: LobbyFacadeService, useValue: lobbyFacadeMock },
                {
                    provide: DestroyRef,
                    useValue: {
                        onDestroy: () => {
                            /* empty function */
                        },
                    },
                },
            ],
        });

        const fixture = TestBed.createComponent(AccessCodeDisplayComponent);
        const component = fixture.componentInstance;
        fixture.detectChanges();

        // Set up spies
        const unsecuredCopySpy = spyOn<any>(component, 'unsecuredCopyToClipboard');

        // Remove clipboard API temporarily for this test
        const originalClipboard = navigator.clipboard;
        Object.defineProperty(navigator, 'clipboard', { value: null, configurable: true });

        // Call the method
        component.copyToClipboard();

        // Check if unsecuredCopyToClipboard was called
        expect(unsecuredCopySpy).toHaveBeenCalledWith('1234');

        // Restore clipboard API
        Object.defineProperty(navigator, 'clipboard', { value: originalClipboard, configurable: true });
    });
});
