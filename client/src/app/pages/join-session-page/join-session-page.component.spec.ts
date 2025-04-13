/* eslint-disable max-lines */
import { CommonModule } from '@angular/common';
import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { ConnectionState } from '@app/enums/session.enum';
import { JoinFormControl } from '@app/enums/validation.enum';
import { ConnectionStatus } from '@app/interfaces/session/connection.interface';
import { ConnectionStatusService } from '@app/services/connection-status/connection-status.service';
import { JoinSessionService } from '@app/services/join-session/join-session.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import { JoinSessionPageComponent } from './join-session-page.component';

fdescribe('JoinSessionPageComponent', () => {
    let component: JoinSessionPageComponent;
    let fixture: ComponentFixture<JoinSessionPageComponent>;
    let joinSessionServiceMock: jasmine.SpyObj<JoinSessionService>;
    let routerMock: jasmine.SpyObj<Router>;
    let userRoleServiceMock: jasmine.SpyObj<UserRoleService>;
    let connectionStatusServiceMock: jasmine.SpyObj<ConnectionStatusService>;
    let connectionStatusSubject: BehaviorSubject<ConnectionStatus>;
    let errorSubject: Subject<string | null>;
    let mockFormGroup: FormGroup;
    let disableSpy: jasmine.Spy;
    let enableSpy: jasmine.Spy;
    let markAllAsTouchedSpy: jasmine.Spy;

    beforeEach(fakeAsync(async () => {
        connectionStatusSubject = new BehaviorSubject<ConnectionStatus>({
            state: ConnectionState.Connected,
        });

        errorSubject = new Subject<string | null>();

        mockFormGroup = new FormGroup({
            [JoinFormControl.AccessCode]: new FormControl('1234'),
        });
        disableSpy = spyOn(mockFormGroup, 'disable').and.callThrough();
        enableSpy = spyOn(mockFormGroup, 'enable').and.callThrough();
        markAllAsTouchedSpy = spyOn(mockFormGroup, 'markAllAsTouched').and.callThrough();

        joinSessionServiceMock = jasmine.createSpyObj(
            'JoinSessionService',
            ['reconnectToSocketServer', 'clearErrorMessage', 'verifyAndJoinRoom', 'resetForm'],
            {
                joinForm: mockFormGroup,
                error$: errorSubject.asObservable(),
            },
        );

        joinSessionServiceMock.verifyAndJoinRoom.and.returnValue(of(true));

        userRoleServiceMock = jasmine.createSpyObj('UserRoleService', ['setParticipant']);

        connectionStatusServiceMock = jasmine.createSpyObj('ConnectionStatusService', ['getConnectionStatus', 'reconnectToSocketServer']);
        connectionStatusServiceMock.getConnectionStatus.and.returnValue(connectionStatusSubject.asObservable());

        routerMock = jasmine.createSpyObj('Router', ['navigate']);

        await TestBed.configureTestingModule({
            imports: [CommonModule, ReactiveFormsModule, JoinSessionPageComponent],
            providers: [
                provideZoneChangeDetection({ eventCoalescing: false }),
                { provide: JoinSessionService, useValue: joinSessionServiceMock },
                { provide: UserRoleService, useValue: userRoleServiceMock },
                { provide: Router, useValue: routerMock },
                { provide: ConnectionStatusService, useValue: connectionStatusServiceMock },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(JoinSessionPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
        tick();
    }));

    it('should create', fakeAsync(() => {
        expect(component).toBeTruthy();
    }));

    it('should initialize properly in ngOnInit', fakeAsync(() => {
        // Reset calls
        joinSessionServiceMock.reconnectToSocketServer.calls.reset();
        userRoleServiceMock.setParticipant.calls.reset();
        joinSessionServiceMock.resetForm.calls.reset();

        // Call ngOnInit again
        component.ngOnInit();
        tick();

        // Verify calls
        expect(joinSessionServiceMock.reconnectToSocketServer).toHaveBeenCalled();
        expect(userRoleServiceMock.setParticipant).toHaveBeenCalled();
        expect(joinSessionServiceMock.resetForm).toHaveBeenCalled();
    }));

    it('should handle various component methods', fakeAsync(() => {
        // Test clearErrors
        component.clearErrors();
        expect(joinSessionServiceMock.clearErrorMessage).toHaveBeenCalled();

        // Test tryReconnect
        component.tryReconnect();
        expect(joinSessionServiceMock.reconnectToSocketServer).toHaveBeenCalled();

        // Test onReturn
        component.onReturn();
        tick();
        expect(joinSessionServiceMock.resetForm).toHaveBeenCalled();
        expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);

        // Test submitForm
        component.submitForm();
        tick();

        // Test ngOnDestroy
        component.ngOnDestroy();
        tick();
        expect(joinSessionServiceMock.resetForm).toHaveBeenCalled();

        // Test computed properties
        expect(component.isConnected()).toBeDefined();
        expect(component.isConnecting()).toBeDefined();
        expect(component.isLoading()).toBeDefined();
    }));

    it('should set loading to false when verifyAndJoinRoom throws an error', fakeAsync(() => {
        // Arrange
        joinSessionServiceMock.verifyAndJoinRoom.and.returnValue(throwError(() => new Error('Test error')));

        // Act
        component.submitForm();
        tick();

        // Assert
        expect(component.isLoading()).toBeFalse();
    }));

    it('should set loading to false when verifyAndJoinRoom completes', fakeAsync(() => {
        // Arrange
        joinSessionServiceMock.verifyAndJoinRoom.and.returnValue(of(false));

        // Act
        component.submitForm();
        tick();

        // Assert
        expect(component.isLoading()).toBeFalse();
    }));

    it('should set loading to false after successful join and navigate to character creation', fakeAsync(() => {
        // Arrange
        joinSessionServiceMock.verifyAndJoinRoom.and.returnValue(of(true));

        // Act
        component.submitForm();
        tick();

        // Assert
        expect(component.isLoading()).toBeFalse();
        expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.characterCreation]);
    }));

    it('should not call verifyAndJoinRoom when already loading', fakeAsync(() => {
        component['loading'].set(true);
        tick();

        component.submitForm();
        tick();

        expect(joinSessionServiceMock.verifyAndJoinRoom).not.toHaveBeenCalled();
    }));

    describe('Form handling', () => {
        it('should not submit form when not connected (line 60 & 93)', fakeAsync(() => {
            component['connection'].set({
                isConnected: false,
                isConnecting: false,
            });
            fixture.detectChanges();
            tick();

            joinSessionServiceMock.verifyAndJoinRoom.calls.reset();

            component.submitForm();
            tick();

            expect(joinSessionServiceMock.verifyAndJoinRoom).not.toHaveBeenCalled();
        }));

        it('should return false from canSubmitForm when not connected (line 93)', fakeAsync(() => {
            component['connection'].set({
                isConnected: false,
                isConnecting: false,
            });
            fixture.detectChanges();
            tick();

            const result = component['canSubmitForm']();
            tick();

            expect(result).toBeFalse();
        }));

        it('should return false from canSubmitForm when form is invalid', fakeAsync(() => {
            mockFormGroup.setErrors({ invalid: true });
            tick();

            // Reset markAllAsTouched spy to ensure clean state
            markAllAsTouchedSpy.calls.reset();

            const result = component['canSubmitForm']();
            tick();

            expect(result).toBeFalse();
            expect(markAllAsTouchedSpy).toHaveBeenCalled();
        }));

        it('should return true from canSubmitForm when connected and form is valid', fakeAsync(() => {
            component['connection'].set({
                isConnected: true,
                isConnecting: false,
            });
            fixture.detectChanges();
            tick();
            mockFormGroup.setErrors(null);
            tick();

            const result = component['canSubmitForm']();
            tick();

            expect(result).toBeTrue();
        }));
    });

    describe('Connection state handling', () => {
        it('should update connection signal based on ConnectionState', fakeAsync(() => {
            component['updateConnectionState'](ConnectionState.Connected);
            tick();
            expect(component.isConnected()).withContext('Connected state - isConnected').toBeTrue();
            expect(component.isConnecting()).withContext('Connected state - isConnecting').toBeFalse();

            component['updateConnectionState'](ConnectionState.Connecting);
            tick();
            expect(component.isConnected()).withContext('Connecting state - isConnected').toBeFalse();
            expect(component.isConnecting()).withContext('Connecting state - isConnecting').toBeTrue();

            component['updateConnectionState'](ConnectionState.Disconnected);
            tick();
            expect(component.isConnected()).withContext('Disconnected state - isConnected').toBeFalse();
            expect(component.isConnecting()).withContext('Disconnected state - isConnecting').toBeFalse();
        }));
    });

    describe('Cleanup and navigation', () => {
        it('should clear error message', fakeAsync(() => {
            component.clearErrors();
            tick();

            expect(joinSessionServiceMock.clearErrorMessage).toHaveBeenCalled();
        }));

        it('should reset form and navigate home on onReturn', fakeAsync(() => {
            component.onReturn();
            tick();

            expect(joinSessionServiceMock.resetForm).toHaveBeenCalled();
            expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
        }));

        it('should reset form and complete destroy$ on ngOnDestroy', fakeAsync(() => {
            const destroySpy = spyOn(component['destroy$'], 'complete').and.callThrough();
            component.ngOnDestroy();
            tick();

            expect(joinSessionServiceMock.resetForm).toHaveBeenCalled();
            expect(destroySpy).toHaveBeenCalled();
        }));
    });

    describe('setupFormConnectionEffect', () => {
        it('should disable form when connection state changes to disconnected (line 105)', fakeAsync(() => {
            // Reset spies for this specific test
            enableSpy.calls.reset();
            disableSpy.calls.reset();

            // Ensure the form is initially enabled
            mockFormGroup.enable();
            fixture.detectChanges();
            tick();

            // Now change connection state to disconnected
            connectionStatusSubject.next({ state: ConnectionState.Disconnected });
            fixture.detectChanges();
            tick();

            // Force change detection to ensure effect runs
            component['updateConnectionState'](ConnectionState.Disconnected);
            fixture.detectChanges();
            tick();

            expect(mockFormGroup.disabled).withContext('Form should be disabled').toBeTrue();
            expect(disableSpy).withContext('disable should be called').toHaveBeenCalled();
        }));

        it('should enable form when connection state changes to connected', fakeAsync(() => {
            // Reset spies for this specific test
            enableSpy.calls.reset();
            disableSpy.calls.reset();

            // First disconnect to setup the test
            connectionStatusSubject.next({ state: ConnectionState.Disconnected });
            fixture.detectChanges();
            tick();
            component['updateConnectionState'](ConnectionState.Disconnected);
            fixture.detectChanges();
            tick();

            // Verify form is disabled
            expect(mockFormGroup.disabled).withContext('Form should be disabled initially').toBeTrue();

            // Reset spies after initial setup
            enableSpy.calls.reset();
            disableSpy.calls.reset();

            // Now change to connected
            connectionStatusSubject.next({ state: ConnectionState.Connected });
            fixture.detectChanges();
            tick();
            component['updateConnectionState'](ConnectionState.Connected);
            fixture.detectChanges();
            tick();

            expect(mockFormGroup.enabled).withContext('Form should be enabled').toBeTrue();
            expect(enableSpy).withContext('enable should be called').toHaveBeenCalled();
        }));

        it('should disable form when connection state changes to connecting', fakeAsync(() => {
            // Reset spies for this specific test
            enableSpy.calls.reset();
            disableSpy.calls.reset();

            // Ensure form is initially enabled
            mockFormGroup.enable();
            fixture.detectChanges();
            tick();

            // Now change to connecting
            connectionStatusSubject.next({ state: ConnectionState.Connecting });
            fixture.detectChanges();
            tick();
            component['updateConnectionState'](ConnectionState.Connecting);
            fixture.detectChanges();
            tick();

            expect(mockFormGroup.disabled).withContext('Form should be disabled').toBeTrue();
            expect(disableSpy).withContext('disable should be called').toHaveBeenCalled();
        }));

        it('should handle multiple connection state changes correctly', fakeAsync(() => {
            // First set to disconnected
            connectionStatusSubject.next({ state: ConnectionState.Disconnected });
            fixture.detectChanges();
            tick();
            component['updateConnectionState'](ConnectionState.Disconnected);
            fixture.detectChanges();
            tick();

            expect(mockFormGroup.disabled).withContext('Should be disabled when Disconnected').toBeTrue();

            // Then to connecting
            connectionStatusSubject.next({ state: ConnectionState.Connecting });
            fixture.detectChanges();
            tick();
            component['updateConnectionState'](ConnectionState.Connecting);
            fixture.detectChanges();
            tick();

            expect(mockFormGroup.disabled).withContext('Should be disabled when Connecting').toBeTrue();

            // Then to connected
            connectionStatusSubject.next({ state: ConnectionState.Connected });
            fixture.detectChanges();
            tick();
            component['updateConnectionState'](ConnectionState.Connected);
            fixture.detectChanges();
            tick();

            expect(mockFormGroup.enabled).withContext('Should be enabled when Connected').toBeTrue();

            // And back to connecting
            connectionStatusSubject.next({ state: ConnectionState.Connecting });
            fixture.detectChanges();
            tick();
            component['updateConnectionState'](ConnectionState.Connecting);
            fixture.detectChanges();
            tick();

            expect(mockFormGroup.disabled).withContext('Should be disabled when Connecting again').toBeTrue();
        }));
    });

    describe('Submit form logic', () => {
        it('should handle form submission correctly based on validity and connection state', fakeAsync(() => {
            // Scenario 1: Valid submission
            component['connection'].set({ isConnected: true, isConnecting: false });
            mockFormGroup.get(JoinFormControl.AccessCode)?.setValue('5678');
            mockFormGroup.setErrors(null);
            fixture.detectChanges();
            tick();

            component.submitForm();
            tick();

            expect(joinSessionServiceMock.verifyAndJoinRoom).toHaveBeenCalledWith('5678');

            // Scenario 2: Invalid submission
            joinSessionServiceMock.verifyAndJoinRoom.calls.reset();
            markAllAsTouchedSpy.calls.reset();
            mockFormGroup.setErrors({ required: true });
            fixture.detectChanges();
            tick();

            component.submitForm();
            tick();

            expect(markAllAsTouchedSpy).toHaveBeenCalled();
            expect(joinSessionServiceMock.verifyAndJoinRoom).not.toHaveBeenCalled();

            // Scenario 3: Null access code
            joinSessionServiceMock.verifyAndJoinRoom.calls.reset();
            mockFormGroup.get(JoinFormControl.AccessCode)?.setValue(null);
            mockFormGroup.setErrors(null);
            fixture.detectChanges();
            tick();

            component.submitForm();
            tick();

            expect(joinSessionServiceMock.verifyAndJoinRoom).toHaveBeenCalledWith('');
        }));
    });

    describe('Subscription cleanup', () => {
        it('should complete the destroy$ subject in cleanupSubscriptions', fakeAsync(() => {
            const nextSpy = spyOn(component['destroy$'], 'next');
            const completeSpy = spyOn(component['destroy$'], 'complete');

            component['cleanupSubscriptions']();
            tick();

            expect(nextSpy).toHaveBeenCalled();
            expect(completeSpy).toHaveBeenCalled();
        }));
    });

    describe('Loading state', () => {
        it('should set loading state correctly via setLoading', fakeAsync(() => {
            expect(component.isLoading()).toBeFalse();

            component['setLoading'](true);
            tick();
            expect(component.isLoading()).toBeTrue();

            component['setLoading'](false);
            tick();
            expect(component.isLoading()).toBeFalse();
        }));
    });

    describe('handleJoinRoomResponse logic', () => {
        it('should navigate on success and not navigate on failure', fakeAsync(() => {
            // Scenario 1: Success = true
            routerMock.navigate.calls.reset();
            component['loading'].set(true);
            tick();

            component['handleJoinRoomResponse'](true);
            tick();

            expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.characterCreation]);
            expect(component.isLoading()).toBeFalse();

            // Scenario 2: Success = false
            routerMock.navigate.calls.reset();
            component['loading'].set(true);
            tick();

            component['handleJoinRoomResponse'](false);
            tick();

            expect(routerMock.navigate).not.toHaveBeenCalled();
            expect(component.isLoading()).toBeFalse();
        }));
    });

    describe('processJoinGame logic', () => {
        it('should handle loading state and service call flow', fakeAsync(() => {
            // Scenario 1: Already loading
            component['loading'].set(true);
            tick();
            joinSessionServiceMock.verifyAndJoinRoom.calls.reset();

            component['processJoinGame']('any-code');
            tick();

            expect(joinSessionServiceMock.verifyAndJoinRoom).not.toHaveBeenCalled();

            // Scenario 2: Not loading - Full flow (success, error, completion)
            component['loading'].set(false); // Ensure not loading
            tick();
            const setLoadingSpy = spyOn<any>(component, 'setLoading').and.callThrough();
            const handleResponseSpy = spyOn<any>(component, 'handleJoinRoomResponse').and.callThrough();
            const verifySubject = new Subject<boolean>();
            joinSessionServiceMock.verifyAndJoinRoom.and.returnValue(verifySubject.asObservable());

            component['processJoinGame']('test-code');
            tick(); // Allow promise/async operations in processJoinGame to start
            fixture.detectChanges(); // Update view based on initial setLoading(true)

            expect(setLoadingSpy).toHaveBeenCalledWith(true);
            expect(joinSessionServiceMock.verifyAndJoinRoom).toHaveBeenCalledWith('test-code');
            expect(component.isLoading()).toBeTrue();

            verifySubject.next(true);
            tick();
            fixture.detectChanges();

            expect(handleResponseSpy).toHaveBeenCalledWith(true);
            expect(setLoadingSpy).toHaveBeenCalledWith(false);
            expect(component.isLoading()).toBeFalse();
            setLoadingSpy.calls.reset();
            handleResponseSpy.calls.reset();

            component['processJoinGame']('test-code-error');
            tick();
            tick(); // Add extra tick for computed signal update
            fixture.detectChanges(); // Ensure loading(true) is processed
            fixture.detectChanges(); // Add another detectChanges for computed signal update
            expect(setLoadingSpy).toHaveBeenCalledWith(true);
            expect(component.isLoading()).toBeTrue();

            verifySubject.error('failed');
            tick();
            fixture.detectChanges();

            expect(handleResponseSpy).not.toHaveBeenCalled();
            expect(setLoadingSpy).toHaveBeenCalledWith(false);
            expect(component.isLoading()).toBeFalse();
            setLoadingSpy.calls.reset();
            handleResponseSpy.calls.reset();

            // Act: Initiate again and simulate completion without next
            const completionSubject = new Subject<boolean>(); // Use Subject<boolean> for control
            joinSessionServiceMock.verifyAndJoinRoom.and.returnValue(completionSubject.asObservable());
            component['processJoinGame']('test-code-complete');
            tick();
            fixture.detectChanges(); // Ensure loading(true) is processed
            expect(setLoadingSpy).toHaveBeenCalledWith(true);
            expect(component['loading']()).withContext('Source loading signal after processJoinGame start (completion)').toBeTrue();

            // Manually complete the observable
            completionSubject.complete();
            tick();
            fixture.detectChanges();

            expect(handleResponseSpy).not.toHaveBeenCalled();
            expect(setLoadingSpy).toHaveBeenCalledWith(false);
            expect(component['loading']()).withContext('Source loading signal after completion').toBeFalse();
        }));
    });
});
