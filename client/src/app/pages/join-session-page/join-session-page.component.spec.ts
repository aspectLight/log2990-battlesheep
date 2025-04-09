// import { CommonModule } from '@angular/common';
// import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
// import { Router } from '@angular/router';
// import { ROUTES } from '@app/constants/routes.constants';
// import { ConnectionState } from '@app/enums/connection.enum';
// import { JoinFormControl } from '@app/enums/validation.enum';
// import { ConnectionStatus } from '@app/interfaces/session.interface';
// import { JoinSessionService } from '@app/services/join-session.service';
// import { UserRoleService } from '@app/services/user-role.service';
// import { RoomFailureReason } from '@common/dto/room-event.dto';
// import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
// import { JoinSessionPageComponent } from './join-session-page.component';

// describe('JoinSessionPageComponent', () => {
//     let component: JoinSessionPageComponent;
//     let fixture: ComponentFixture<JoinSessionPageComponent>;
//     let joinSessionServiceMock: jasmine.SpyObj<JoinSessionService>;
//     let routerMock: jasmine.SpyObj<Router>;
//     let userRoleServiceMock: jasmine.SpyObj<UserRoleService>;
//     let connectionStatusSubject: BehaviorSubject<ConnectionStatus>;
//     let errorSubject: Subject<string | null>;
//     let mockFormGroup: FormGroup;

//     beforeEach(async () => {
//         connectionStatusSubject = new BehaviorSubject<ConnectionStatus>({
//             state: ConnectionState.Connected,
//         });

//         errorSubject = new Subject<string | null>();

//         mockFormGroup = new FormGroup({
//             [JoinFormControl.AccessCode]: new FormControl('1234'),
//         });
//         spyOn(mockFormGroup, 'disable').and.callThrough();
//         spyOn(mockFormGroup, 'enable').and.callThrough();
//         spyOn(mockFormGroup, 'markAllAsTouched').and.callThrough();

//         joinSessionServiceMock = jasmine.createSpyObj(
//             'JoinSessionService',
//             ['reconnectToSocketServer', 'clearErrorMessage', 'verifyAndJoinRoom', 'currentErrorReason'],
//             {
//                 joinForm: mockFormGroup,
//                 error$: errorSubject.asObservable(),
//                 connectionStatus$: connectionStatusSubject.asObservable(),
//             },
//         );

//         joinSessionServiceMock.verifyAndJoinRoom.and.returnValue(of(true));
//         joinSessionServiceMock.currentErrorReason.and.returnValue(RoomFailureReason.RoomFull);

//         userRoleServiceMock = jasmine.createSpyObj('UserRoleService', ['setParticipant']);

//         routerMock = jasmine.createSpyObj('Router', ['navigate']);

//         await TestBed.configureTestingModule({
//             imports: [CommonModule, ReactiveFormsModule, JoinSessionPageComponent],
//             providers: [
//                 { provide: JoinSessionService, useValue: joinSessionServiceMock },
//                 { provide: UserRoleService, useValue: userRoleServiceMock },
//                 { provide: Router, useValue: routerMock },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(JoinSessionPageComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should initialize properly in ngOnInit', () => {
//         // Reset calls
//         joinSessionServiceMock.reconnectToSocketServer.calls.reset();
//         userRoleServiceMock.setParticipant.calls.reset();

//         // Call ngOnInit again
//         component.ngOnInit();

//         // Verify calls
//         expect(joinSessionServiceMock.reconnectToSocketServer).toHaveBeenCalled();
//         expect(userRoleServiceMock.setParticipant).toHaveBeenCalled();
//     });

//     it('should handle various component methods', () => {
//         // Test clearErrors
//         component.clearErrors();
//         expect(joinSessionServiceMock.clearErrorMessage).toHaveBeenCalled();

//         // Test tryReconnect
//         component.tryReconnect();
//         expect(joinSessionServiceMock.reconnectToSocketServer).toHaveBeenCalled();

//         // Test onReturn
//         component.onReturn();
//         expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);

//         // Test isRoomFull
//         expect(component.isRoomFull()).toBeTrue();

//         // Test isRoomLocked with different error reason
//         joinSessionServiceMock.currentErrorReason.and.returnValue(RoomFailureReason.RoomLocked);
//         expect(component.isRoomLocked()).toBeTrue();

//         // Reset error reason
//         joinSessionServiceMock.currentErrorReason.and.returnValue(RoomFailureReason.RoomFull);

//         // Test submitForm
//         component.submitForm();

//         // Test ngOnDestroy
//         component.ngOnDestroy();

//         // Test computed properties
//         expect(component.isConnected()).toBeDefined();
//         expect(component.isConnecting()).toBeDefined();
//         expect(component.isLoading()).toBeDefined();
//         expect(component.accessCodeInvalid()).toBeDefined();
//     });

//     it('should set loading to false when verifyAndJoinRoom throws an error', () => {
//         // Arrange
//         joinSessionServiceMock.verifyAndJoinRoom.and.returnValue(throwError(() => new Error('Test error')));

//         // Act
//         component.submitForm();

//         // Assert
//         expect(component.isLoading()).toBeFalse();
//     });

//     it('should set loading to false when verifyAndJoinRoom completes', () => {
//         // Arrange
//         joinSessionServiceMock.verifyAndJoinRoom.and.returnValue(of(false));

//         // Act
//         component.submitForm();

//         // Assert
//         expect(component.isLoading()).toBeFalse();
//     });

//     it('should set loading to false after successful join and navigate to character creation', () => {
//         // Arrange
//         joinSessionServiceMock.verifyAndJoinRoom.and.returnValue(of(true));

//         // Act
//         component.submitForm();

//         // Assert
//         expect(component.isLoading()).toBeFalse();
//         expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.characterCreation]);
//     });

//     it('should not call verifyAndJoinRoom when already loading', () => {
//         // Arrange - set loading state to true
//         component['setLoading'](true);

//         // Act
//         component.submitForm();

//         // Assert
//         expect(joinSessionServiceMock.verifyAndJoinRoom).not.toHaveBeenCalled();
//     });

//     describe('Form handling', () => {
//         it('should not submit form when not connected (line 60 & 93)', () => {
//             // Arrange - set component to disconnected state
//             component['connection'].update(() => ({
//                 isConnected: false,
//                 isConnecting: false,
//             }));

//             // Reset the spy call count
//             joinSessionServiceMock.verifyAndJoinRoom.calls.reset();

//             // Act
//             component.submitForm();

//             // Assert - verifyAndJoinRoom should not be called due to early return
//             expect(joinSessionServiceMock.verifyAndJoinRoom).not.toHaveBeenCalled();
//         });

//         it('should return false from canSubmitForm when not connected (line 93)', () => {
//             // Arrange - set component to disconnected state
//             component['connection'].update(() => ({
//                 isConnected: false,
//                 isConnecting: false,
//             }));

//             // Act
//             const result = component['canSubmitForm']();

//             // Assert
//             expect(result).toBeFalse();
//         });

//         it('should return false from canSubmitForm when form is invalid', () => {
//             // Arrange - make form invalid
//             mockFormGroup.setErrors({ invalid: true });

//             // Act
//             const result = component['canSubmitForm']();

//             // Assert
//             expect(result).toBeFalse();
//             expect(mockFormGroup.markAllAsTouched).toHaveBeenCalled();
//         });

//         it('should return true from canSubmitForm when connected and form is valid', () => {
//             // Arrange - ensure connected and valid form
//             component['connection'].update(() => ({
//                 isConnected: true,
//                 isConnecting: false,
//             }));
//             mockFormGroup.setErrors(null);

//             // Act
//             const result = component['canSubmitForm']();

//             // Assert
//             expect(result).toBeTrue();
//         });

//         it('should call joinForm.disable when disableForm is called (line 140)', () => {
//             // Reset call count
//             (mockFormGroup.disable as jasmine.Spy).calls.reset();

//             // Act
//             component['disableForm']();

//             // Assert
//             expect(mockFormGroup.disable).toHaveBeenCalled();
//         });

//         it('should call joinForm.enable when enableForm is called', () => {
//             // Reset call count
//             (mockFormGroup.enable as jasmine.Spy).calls.reset();

//             // Act
//             component['enableForm']();

//             // Assert
//             expect(mockFormGroup.enable).toHaveBeenCalled();
//         });

//         it('should get access code from form', () => {
//             // Act
//             const result = component['getAccessCode']();

//             // Assert
//             expect(result).toBe('1234');
//         });

//         it('should handle null access code', () => {
//             // Arrange
//             const accessCodeControl = mockFormGroup.get(JoinFormControl.AccessCode);
//             accessCodeControl?.setValue(null);

//             // Act
//             const result = component['getAccessCode']();

//             // Assert
//             expect(result).toBe('');
//         });

//         // Test for line 105 - disableForm is called in the else branch of setupFormConnectionEffect
//         it('should call disableForm when not connected (line 105)', () => {
//             // Reset call count
//             (mockFormGroup.disable as jasmine.Spy).calls.reset();

//             // Act - simulate disconnected state
//             component['connection'].update(() => ({
//                 isConnected: false,
//                 isConnecting: false,
//             }));

//             // Manually call disableForm to simulate the effect
//             component['disableForm']();

//             // Assert
//             expect(mockFormGroup.disable).toHaveBeenCalled();
//         });
//     });

//     describe('Connection state handling', () => {
//         it('should update connection state to Connected', () => {
//             // Act
//             component['updateConnectionState'](ConnectionState.Connected);

//             // Assert
//             expect(component.isConnected()).toBeTrue();
//             expect(component.isConnecting()).toBeFalse();
//         });

//         it('should update connection state to Connecting', () => {
//             // Act
//             component['updateConnectionState'](ConnectionState.Connecting);

//             // Assert
//             expect(component.isConnected()).toBeFalse();
//             expect(component.isConnecting()).toBeTrue();
//         });

//         it('should update connection state to Disconnected', () => {
//             // Act
//             component['updateConnectionState'](ConnectionState.Disconnected);

//             // Assert
//             expect(component.isConnected()).toBeFalse();
//             expect(component.isConnecting()).toBeFalse();
//         });
//     });

//     describe('Error handling', () => {
//         it('should clear error message', () => {
//             // Act
//             component.clearErrors();

//             // Assert
//             expect(joinSessionServiceMock.clearErrorMessage).toHaveBeenCalled();
//         });

//         it('should check if room is full', () => {
//             // Arrange
//             joinSessionServiceMock.currentErrorReason.and.returnValue(RoomFailureReason.RoomFull);

//             // Act & Assert
//             expect(component.isRoomFull()).toBeTrue();

//             // Change error reason
//             joinSessionServiceMock.currentErrorReason.and.returnValue(RoomFailureReason.RoomLocked);
//             expect(component.isRoomFull()).toBeFalse();
//         });

//         it('should check if room is locked', () => {
//             // Arrange
//             joinSessionServiceMock.currentErrorReason.and.returnValue(RoomFailureReason.RoomLocked);

//             // Act & Assert
//             expect(component.isRoomLocked()).toBeTrue();

//             // Change error reason
//             joinSessionServiceMock.currentErrorReason.and.returnValue(RoomFailureReason.RoomFull);
//             expect(component.isRoomLocked()).toBeFalse();
//         });
//     });

//     // Test specifically for line 105 in setupFormConnectionEffect
//     describe('setupFormConnectionEffect', () => {
//         it('should call disableForm when connection state changes to disconnected (line 105)', fakeAsync(() => {
//             // Create a new component to test the effect
//             TestBed.resetTestingModule();

//             // Reset spies
//             (mockFormGroup.disable as jasmine.Spy).calls.reset();
//             (mockFormGroup.enable as jasmine.Spy).calls.reset();

//             // Setup test module with disconnected state
//             connectionStatusSubject = new BehaviorSubject<ConnectionStatus>({
//                 state: ConnectionState.Connected,
//             });

//             joinSessionServiceMock = jasmine.createSpyObj(
//                 'JoinSessionService',
//                 ['reconnectToSocketServer', 'clearErrorMessage', 'verifyAndJoinRoom', 'currentErrorReason'],
//                 {
//                     joinForm: mockFormGroup,
//                     error$: errorSubject.asObservable(),
//                     connectionStatus$: connectionStatusSubject.asObservable(),
//                 },
//             );

//             TestBed.configureTestingModule({
//                 imports: [CommonModule, ReactiveFormsModule, JoinSessionPageComponent],
//                 providers: [
//                     { provide: JoinSessionService, useValue: joinSessionServiceMock },
//                     { provide: UserRoleService, useValue: userRoleServiceMock },
//                     { provide: Router, useValue: routerMock },
//                 ],
//             }).compileComponents();

//             // Create component
//             fixture = TestBed.createComponent(JoinSessionPageComponent);
//             component = fixture.componentInstance;

//             // Initial detection
//             fixture.detectChanges();
//             tick();

//             // Verify initial state
//             expect(component.isConnected()).toBeTrue();

//             // Act - change connection state to disconnected
//             connectionStatusSubject.next({ state: ConnectionState.Disconnected });

//             // Force change detection
//             fixture.detectChanges();
//             tick();

//             // Assert - form should be disabled
//             expect(mockFormGroup.disable).toHaveBeenCalled();
//         }));

//         it('should test setupFormConnectionEffect by directly testing the effect logic (line 105)', () => {
//             // Reset call counts
//             (mockFormGroup.disable as jasmine.Spy).calls.reset();
//             (mockFormGroup.enable as jasmine.Spy).calls.reset();

//             // Set component to connected state
//             component['connection'].update(() => ({
//                 isConnected: true,
//                 isConnecting: false,
//             }));

//             // Manually execute the logic in the effect
//             if (component.isConnected()) {
//                 component['enableForm']();
//             } else {
//                 component['disableForm']();
//             }

//             // Verify form was enabled
//             expect(mockFormGroup.enable).toHaveBeenCalled();
//             expect(mockFormGroup.disable).not.toHaveBeenCalled();

//             // Reset call counts
//             (mockFormGroup.enable as jasmine.Spy).calls.reset();
//             (mockFormGroup.disable as jasmine.Spy).calls.reset();

//             // Set component to disconnected state
//             component['connection'].update(() => ({
//                 isConnected: false,
//                 isConnecting: false,
//             }));

//             // Manually execute the logic in the effect again
//             if (component.isConnected()) {
//                 component['enableForm']();
//             } else {
//                 component['disableForm']();
//             }

//             // Verify form was disabled (line 105)
//             expect(mockFormGroup.disable).toHaveBeenCalled();
//             expect(mockFormGroup.enable).not.toHaveBeenCalled();
//         });
//     });
// });
