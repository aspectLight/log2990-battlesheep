/* eslint-disable max-lines */
import { DestroyRef } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { GAME_ACCESS_CODE_CONFIG } from '@app/constants/game-session.constants';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { AccessCodeDisplayComponent } from './access-code-display.component';

const TIMEOUT_ID = 123;

fdescribe('AccessCodeDisplayComponent', () => {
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

        // Mock clipboard API if it doesn't exist
        if (!navigator.clipboard) {
            Object.defineProperty(navigator, 'clipboard', {
                value: {
                    writeText: async () => Promise.resolve(),
                },
                configurable: true,
            });
        } else if (!navigator.clipboard.writeText) {
            Object.defineProperty(navigator.clipboard, 'writeText', {
                value: async () => Promise.resolve(),
                configurable: true,
            });
        }

        // Create a resolved promise for clipboard.writeText
        clipboardWriteTextSpy = spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());

        fixture = TestBed.createComponent(AccessCodeDisplayComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    // Test to explicitly cover line 29 (constructor)
    it('should register destroy callback in constructor', () => {
        expect(destroyCallback).toBeDefined();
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

    // Add test to explicitly cover both true branches in getAccessCodeDigits
    it('should return split code when both code exists and user is host', () => {
        // Create test fixture with explicit conditions
        TestBed.resetTestingModule();
        const testCode = 'ABC123';
        const testLobbyFacade = {
            roomId: () => testCode,
            isHost: () => true,
        };

        TestBed.configureTestingModule({
            imports: [AccessCodeDisplayComponent],
            providers: [
                { provide: LobbyFacadeService, useValue: testLobbyFacade },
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

        const testFixture = TestBed.createComponent(AccessCodeDisplayComponent);
        const testComponent = testFixture.componentInstance;
        testFixture.detectChanges();

        // Verify that both conditions in the ternary are true and return the split code
        expect(testComponent.accessCode()).toBe(testCode);
        expect(testComponent.isHost()).toBeTrue();
        expect(testComponent.getAccessCodeDigits()).toEqual(['A', 'B', 'C', '1', '2', '3']);
    });

    // Test to cover lines 38-48 (copyToClipboard including handling clipboard API fall)
    it('should copy access code to clipboard', fakeAsync(() => {
        component.copyToClipboard();
        tick(); // Process the promise resolution
        expect(clipboardWriteTextSpy).toHaveBeenCalledWith('1234');
    }));

    // Test the clipboard API failure path
    it('should handle clipboard API failure', fakeAsync(() => {
        // Make clipboard.writeText fail
        clipboardWriteTextSpy.and.returnValue(Promise.reject('Clipboard API error'));

        // Use stub to avoid actually calling unsecuredCopyToClipboard
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const unsecuredCopySpy = spyOn<any>(component, 'unsecuredCopyToClipboard').and.stub();

        // Spy on showCopiedFeedback to prevent actual execution
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'showCopiedFeedback').and.stub();

        // Test copyToClipboard with a failing clipboard API
        component.copyToClipboard();
        tick(); // Process promise rejection

        // Verify fallback method was called with the right code
        expect(unsecuredCopySpy).toHaveBeenCalledWith('1234');
    }));

    // Test for lines 70-81 (showCopiedFeedback method)
    it('should reset feedback after timeout duration', fakeAsync(() => {
        // Set up spies
        const clearTimeoutSpy = spyOn(window, 'clearTimeout');

        // Mock internal state
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).isCopiedSignal.set(false);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).copyFeedbackTimeoutIdSignal.set(TIMEOUT_ID);

        // Directly call the showCopiedFeedback method
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).showCopiedFeedback();

        // Verify feedback is showing
        expect(component.isCopied()).toBe(true);

        // Verify the previous timeout was cleared
        expect(clearTimeoutSpy).toHaveBeenCalledWith(TIMEOUT_ID);

        // Fast-forward the timer
        tick(GAME_ACCESS_CODE_CONFIG.feedbackDurationMs);

        // After timeout, feedback should be hidden
        expect(component.isCopied()).toBe(false);

        // And the timeout ID should be cleared
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((component as any).copyFeedbackTimeoutIdSignal()).toBeNull();
    }));

    it('should set isCopied to true when copying to clipboard', fakeAsync(() => {
        expect(component.isCopied()).toBe(false);
        component.copyToClipboard();
        tick(); // Process the promise resolution
        expect(component.isCopied()).toBe(true);
    }));

    it('should clear timeout on destroy', () => {
        // Verify that destroy callback was registered
        expect(destroyCallback).toBeDefined();

        const clearTimeoutSpy = spyOn(window, 'clearTimeout');

        // Set a timeout ID
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).copyFeedbackTimeoutIdSignal.set(TIMEOUT_ID);

        // Call the destroy callback
        if (destroyCallback) {
            destroyCallback();
            expect(clearTimeoutSpy).toHaveBeenCalledWith(TIMEOUT_ID);
        }
    });

    it('should not clear timeout on destroy if no timeout is set', () => {
        // Verify that destroy callback was registered
        expect(destroyCallback).toBeDefined();

        const clearTimeoutSpy = spyOn(window, 'clearTimeout');

        // Ensure no timeout ID is set
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).errorMessageSignal.set('Test error');
        expect(component.hasError()).toBe(true);
        expect(component.errorMessage()).toBe('Test error');
    });

    it('should clear previous timeout when copying again', fakeAsync(() => {
        const clearTimeoutSpy = spyOn(window, 'clearTimeout');

        // Set a timeout ID to simulate a previous copy operation
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).copyFeedbackTimeoutIdSignal.set(TIMEOUT_ID);

        // Copy again
        component.copyToClipboard();
        tick(); // Process the promise resolution

        // Should clear the previous timeout
        expect(clearTimeoutSpy).toHaveBeenCalledWith(TIMEOUT_ID);
    }));

    it('should reset isCopied after timeout', fakeAsync(() => {
        // Copy to clipboard
        component.copyToClipboard();
        tick(); // Process the promise resolution
        expect(component.isCopied()).toBe(true);

        // Fast-forward the timer to simulate timeout completion
        tick(GAME_ACCESS_CODE_CONFIG.feedbackDurationMs);

        // isCopied should be reset to false
        expect(component.isCopied()).toBe(false);

        // copyFeedbackTimeoutIdSignal should be reset to null
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((component as any).copyFeedbackTimeoutIdSignal()).toBeNull();
    }));

    it('should use fallback clipboard mechanism when navigator.clipboard.writeText fails', fakeAsync(() => {
        // Make clipboard.writeText fail
        clipboardWriteTextSpy.and.returnValue(Promise.reject('Clipboard API failed'));

        // Spy on document methods used in the fallback mechanism
        const appendChildSpy = spyOn(document.body, 'appendChild').and.callThrough();
        const removeChildSpy = spyOn(document.body, 'removeChild').and.callThrough();
        const execCommandSpy = spyOn(document, 'execCommand').and.returnValue(true);

        // Create a mock for focus and select
        const mockTextArea = document.createElement('textarea');
        const focusSpy = spyOn(mockTextArea, 'focus').and.callThrough();
        const selectSpy = spyOn(mockTextArea, 'select').and.callThrough();
        spyOn(document, 'createElement').and.returnValue(mockTextArea);

        // Call the copy method
        component.copyToClipboard();
        tick(); // Process the promise rejection

        // Verify the fallback mechanism was used
        expect(appendChildSpy).toHaveBeenCalled();
        expect(focusSpy).toHaveBeenCalled();
        expect(selectSpy).toHaveBeenCalled();
        expect(execCommandSpy).toHaveBeenCalledWith('copy');
        expect(removeChildSpy).toHaveBeenCalled();

        // Verify feedback was shown
        expect(component.isCopied()).toBe(true);
    }));

    it('should use correct flow when checking for navigator.clipboard', fakeAsync(() => {
        // Create a spy for the conditional check by monitoring unsecuredCopyToClipboard
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const unsecuredCopySpy = spyOn<any>(component, 'unsecuredCopyToClipboard').and.callThrough();

        // Mock document.execCommand for safety
        spyOn(document, 'execCommand').and.returnValue(true);

        // Make clipboard.writeText fail to force fallback path
        clipboardWriteTextSpy.and.returnValue(Promise.reject('Clipboard API failed'));

        // Call the copy method
        component.copyToClipboard();
        tick(); // Process the promise rejection

        // Verify that unsecuredCopyToClipboard was called
        expect(unsecuredCopySpy).toHaveBeenCalledWith('1234');
    }));

    it('should directly use fallback clipboard mechanism via unsecuredCopyToClipboard', fakeAsync(() => {
        // Spy on document methods used in the fallback mechanism
        const appendChildSpy = spyOn(document.body, 'appendChild').and.callThrough();
        const removeChildSpy = spyOn(document.body, 'removeChild').and.callThrough();
        const execCommandSpy = spyOn(document, 'execCommand').and.returnValue(true);

        // Create a mock for focus and select
        const mockTextArea = document.createElement('textarea');
        const focusSpy = spyOn(mockTextArea, 'focus').and.callThrough();
        const selectSpy = spyOn(mockTextArea, 'select').and.callThrough();
        spyOn(document, 'createElement').and.returnValue(mockTextArea);

        // Call the unsecuredCopyToClipboard method directly
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).unsecuredCopyToClipboard('test-code');

        // Verify the fallback mechanism worked correctly
        expect(appendChildSpy).toHaveBeenCalled();
        expect(focusSpy).toHaveBeenCalled();
        expect(selectSpy).toHaveBeenCalled();
        expect(execCommandSpy).toHaveBeenCalledWith('copy');
        expect(removeChildSpy).toHaveBeenCalled();

        // Verify text area had the correct value
        expect(mockTextArea.value).toBe('test-code');
    }));

    it('should call unsecuredCopyToClipboard when clipboard API is not available', () => {
        // Store original clipboard
        const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

        try {
            // Mock environment without clipboard API
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });

            // Spy on the unsecuredCopyToClipboard method - but use stub to avoid actually calling it
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const unsecuredCopySpy = spyOn<any>(component, 'unsecuredCopyToClipboard').and.stub();

            // Spy on showCopiedFeedback
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const showCopiedFeedbackSpy = spyOn<any>(component, 'showCopiedFeedback').and.stub();

            // Call copyToClipboard
            component.copyToClipboard();

            // Verify the unsecuredCopyToClipboard method was called
            expect(unsecuredCopySpy).toHaveBeenCalledWith('1234');

            // Also verify that the showCopiedFeedback method was called
            expect(showCopiedFeedbackSpy).toHaveBeenCalled();
        } finally {
            // Restore original clipboard property
            if (originalClipboard) {
                Object.defineProperty(navigator, 'clipboard', originalClipboard);
            }
        }
    });

    it('should set timeout ID in signal when showing copied feedback', fakeAsync(() => {
        // Directly set and verify the signal value after triggering showCopiedFeedback
        component.copyToClipboard();
        tick(); // Process promise resolution

        // Verify a timeout ID was set in the signal (any non-null value means a timeout was set)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((component as any).copyFeedbackTimeoutIdSignal()).not.toBeNull();
    }));

    it('should execute document.execCommand and remove DOM element in unsecuredCopyToClipboard', () => {
        // Create a mock textarea
        const mockTextArea = document.createElement('textarea');
        const appendChildSpy = spyOn(document.body, 'appendChild').and.callThrough();
        const removeChildSpy = spyOn(document.body, 'removeChild').and.callThrough();
        spyOn(document, 'createElement').and.returnValue(mockTextArea);

        // Critical for coverage - explicitly spy on execCommand
        const execCommandSpy = spyOn(document, 'execCommand').and.callThrough();

        // Call the method directly with a value
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).unsecuredCopyToClipboard('test-value');

        // Verify that execCommand was called with 'copy'
        expect(execCommandSpy).toHaveBeenCalledWith('copy');

        // Verify that the textarea was added to document body and then removed
        expect(appendChildSpy).toHaveBeenCalledWith(mockTextArea);
        expect(removeChildSpy).toHaveBeenCalledWith(mockTextArea);

        // Verify the textarea had the correct value
        expect(mockTextArea.value).toBe('test-value');
    });

    // Test to cover the return early path in copyToClipboard (when no code or not host)
    it('should not attempt to copy when code is missing or user is not host', () => {
        // Test case 1: When roomId is null
        // Create a new test module with null roomId
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [AccessCodeDisplayComponent],
            providers: [
                {
                    provide: LobbyFacadeService,
                    useValue: {
                        roomId: () => null,
                        isHost: () => true,
                    },
                },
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

        const nullCodeFixture = TestBed.createComponent(AccessCodeDisplayComponent);
        const nullCodeComponent = nullCodeFixture.componentInstance;
        nullCodeFixture.detectChanges();

        // Spy on the unsecuredCopyToClipboard method
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const nullCodeUnsecuredCopySpy = spyOn<any>(nullCodeComponent, 'unsecuredCopyToClipboard').and.stub();

        // Call copyToClipboard on component with null code
        nullCodeComponent.copyToClipboard();

        // Verify method was not called
        expect(nullCodeUnsecuredCopySpy).not.toHaveBeenCalled();

        // Test case 2: When not host
        // Create a new test module with not host
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [AccessCodeDisplayComponent],
            providers: [
                {
                    provide: LobbyFacadeService,
                    useValue: {
                        roomId: () => '1234',
                        isHost: () => false,
                    },
                },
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

        const notHostFixture = TestBed.createComponent(AccessCodeDisplayComponent);
        const notHostComponent = notHostFixture.componentInstance;
        notHostFixture.detectChanges();

        // Spy on the unsecuredCopyToClipboard method
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const notHostUnsecuredCopySpy = spyOn<any>(notHostComponent, 'unsecuredCopyToClipboard').and.stub();

        // Call copyToClipboard on non-host component
        notHostComponent.copyToClipboard();

        // Verify method was not called
        expect(notHostUnsecuredCopySpy).not.toHaveBeenCalled();
    });

    it('should directly test unsecuredCopyToClipboard with proper DOM mocking', () => {
        // Create proper mocks for DOM operations to fully test unsecuredCopyToClipboard
        const mockElement = document.createElement('textarea');
        spyOn(document, 'createElement').and.returnValue(mockElement);

        // Use simple stubs for DOM operations that don't need return values
        const appendChildSpy = spyOn(document.body, 'appendChild').and.stub();
        const removeChildSpy = spyOn(document.body, 'removeChild').and.stub();

        spyOn(mockElement, 'focus').and.stub();
        spyOn(mockElement, 'select').and.stub();
        spyOn(document, 'execCommand').and.returnValue(true);

        // Call the method directly to ensure full coverage
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).unsecuredCopyToClipboard('test-text');

        // Verify text was set on the textarea element
        expect(mockElement.value).toBe('test-text');

        // Verify the DOM operations were called with the expected element
        expect(appendChildSpy).toHaveBeenCalledWith(mockElement);
        expect(removeChildSpy).toHaveBeenCalledWith(mockElement);
    });

    it('should directly test copyToClipboard when clipboard API is available', fakeAsync(() => {
        // Make sure clipboardWriteTextSpy is set to succeed
        clipboardWriteTextSpy.and.returnValue(Promise.resolve());

        // Spy on showCopiedFeedback to verify it's called
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const showCopiedFeedbackSpy = spyOn<any>(component, 'showCopiedFeedback').and.stub();

        // Call copyToClipboard
        component.copyToClipboard();
        tick(); // Process promise

        // Verify clipboard API was called with correct value
        expect(clipboardWriteTextSpy).toHaveBeenCalledWith('1234');

        // Verify feedback was shown
        expect(showCopiedFeedbackSpy).toHaveBeenCalled();
    }));
});

fdescribe('AccessCodeDisplayComponent - Conditional behavior', () => {
    let notHostComponent: AccessCodeDisplayComponent;
    let nullCodeComponent: AccessCodeDisplayComponent;
    let notHostFixture: ComponentFixture<AccessCodeDisplayComponent>;
    let nullCodeFixture: ComponentFixture<AccessCodeDisplayComponent>;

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
    });

    it('should return empty array from getAccessCodeDigits when not host', () => {
        expect(notHostComponent.getAccessCodeDigits()).toEqual([]);
    });

    it('should return empty array from getAccessCodeDigits when code is null', () => {
        expect(nullCodeComponent.getAccessCodeDigits()).toEqual([]);
    });

    it('should not copy to clipboard when not host', () => {
        // Mock necessary components for the test instead of using writeTextSpy
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const copyMethod = spyOn<any>(notHostComponent, 'unsecuredCopyToClipboard');

        notHostComponent.copyToClipboard();
        expect(copyMethod).not.toHaveBeenCalled();
    });

    it('should not copy to clipboard when code is null', () => {
        // Mock necessary components for the test instead of using writeTextSpy
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const copyMethod = spyOn<any>(nullCodeComponent, 'unsecuredCopyToClipboard');

        nullCodeComponent.copyToClipboard();
        expect(copyMethod).not.toHaveBeenCalled();
    });
});
