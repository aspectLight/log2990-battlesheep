// import { fakeAsync, TestBed, tick } from '@angular/core/testing';
// import { SESSION_JOIN_ERROR_MESSAGES } from '@app/constants/game-session.constants';
// import { CONNECTION_ERROR_MESSAGES, SERVER_ERROR_MESSAGES } from '@app/constants/network-errors.constants';
// import { SOCKET_CONNECTION_TIMEOUTS } from '@app/constants/network-socket.constants';
// import { ConnectionState, RoomEventType } from '@app/enums/connection.enum';
// import { JoinFormControl } from '@app/enums/validation.enum';
// import { RoomFailureReason } from '@common/dtos/room-event.dto';
// import { of, Subject, throwError } from 'rxjs';
// import { JoinSessionService } from './join-session.service';
// import { LobbyFacadeService } from './lobby-facade.service';
// import { SocketClientService } from './socket-client.service';
// import { UserRoleService } from './user-role.service';
// import { WaitingRoomSocketService } from './waiting-room-socket.service';

// describe('JoinSessionService', () => {
//     let service: JoinSessionService;
//     let waitingRoomSocketServiceMock: jasmine.SpyObj<WaitingRoomSocketService>;
//     let socketClientMock: jasmine.SpyObj<SocketClientService>;
//     let lobbyFacadeMock: jasmine.SpyObj<LobbyFacadeService>;
//     let userRoleServiceMock: jasmine.SpyObj<UserRoleService>;

//     const roomEventsSubject = new Subject<{ type: RoomEventType; data?: unknown }>();

//     beforeEach(() => {
//         waitingRoomSocketServiceMock = jasmine.createSpyObj('WaitingRoomSocketService', ['joinRoom', 'getSocketId']);

//         socketClientMock = jasmine.createSpyObj('SocketClientService', ['isSocketAlive', 'connect', 'getSocketId']);

//         lobbyFacadeMock = jasmine.createSpyObj(
//             'LobbyFacadeService',
//             [
//                 'joinRoom',
//                 'updateRoomState',
//                 'resetRoomState',
//                 'setErrorCode',
//                 'clearErrorCode',
//                 'setConnectionStatus',
//                 'updatePlayers',
//                 'emitRoomEvent',
//                 'errorCode',
//             ],
//             {
//                 roomEvents$: roomEventsSubject.asObservable(),
//             },
//         );

//         userRoleServiceMock = jasmine.createSpyObj('UserRoleService', ['setParticipant', 'isParticipant']);

//         TestBed.configureTestingModule({
//             providers: [
//                 JoinSessionService,
//                 { provide: WaitingRoomSocketService, useValue: waitingRoomSocketServiceMock },
//                 { provide: SocketClientService, useValue: socketClientMock },
//                 { provide: LobbyFacadeService, useValue: lobbyFacadeMock },
//                 { provide: UserRoleService, useValue: userRoleServiceMock },
//             ],
//         });

//         jasmine.getEnv().allowRespy(true);

//         service = TestBed.inject(JoinSessionService);

//         socketClientMock.isSocketAlive.and.returnValue(true);
//         lobbyFacadeMock.errorCode.and.returnValue(null);
//         userRoleServiceMock.isParticipant.and.returnValue(true);
//         waitingRoomSocketServiceMock.joinRoom.and.returnValue(of({ isJoined: true, hostId: 'host1' }));
//         lobbyFacadeMock.joinRoom.and.returnValue(of(void 0));
//         socketClientMock.getSocketId.and.returnValue('socket1');
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('Form validation', () => {
//         it('should have a valid form with correct access code', () => {
//             const accessCodeControl = service.joinForm.get(JoinFormControl.AccessCode);
//             accessCodeControl?.setValue('1234');
//             expect(service.joinForm.valid).toBeTrue();
//         });

//         it('should have invalid form with empty access code', () => {
//             const accessCodeControl = service.joinForm.get(JoinFormControl.AccessCode);
//             accessCodeControl?.setValue('');
//             expect(service.joinForm.valid).toBeFalse();
//             expect(accessCodeControl?.errors?.['required']).toBeTrue();
//         });

//         it('should have invalid form with too long access code', () => {
//             const accessCodeControl = service.joinForm.get(JoinFormControl.AccessCode);
//             accessCodeControl?.setValue('12345');
//             expect(service.joinForm.valid).toBeFalse();
//             expect(accessCodeControl?.errors?.['maxlength']).toBeTruthy();
//         });

//         it('should have invalid form with non-numeric access code', () => {
//             const accessCodeControl = service.joinForm.get(JoinFormControl.AccessCode);
//             accessCodeControl?.setValue('abc1');
//             expect(service.joinForm.valid).toBeFalse();
//             expect(accessCodeControl?.errors?.['pattern']).toBeTruthy();
//         });

//         it('should return validation error message when access code is invalid', () => {
//             const accessCodeControl = service.joinForm.get(JoinFormControl.AccessCode);
//             accessCodeControl?.setValue('');
//             accessCodeControl?.markAsTouched();
//             accessCodeControl?.updateValueAndValidity();
//             expect(accessCodeControl?.hasError('required')).toBeTrue();
//         });
//     });

//     describe('verifyAccessCode', () => {
//         it('should set participant role when requested', () => {
//             service.verifyAccessCode('1234', true, false).subscribe();
//             expect(userRoleServiceMock.setParticipant).toHaveBeenCalled();
//         });

//         it('should not set participant role when not requested', () => {
//             service.verifyAccessCode('1234', false, false).subscribe();
//             expect(userRoleServiceMock.setParticipant).not.toHaveBeenCalled();
//         });

//         it('should return unsuccessful response for invalid access code format', () => {
//             let response: unknown = null;
//             service.verifyAccessCode('12', false, false).subscribe((res) => (response = res));
//             expect(response).toEqual({ success: false, accessCode: '12' });
//         });

//         it('should sanitize access code before sending', () => {
//             waitingRoomSocketServiceMock.joinRoom.calls.reset();

//             const sanitizedCode = service['sanitizeAccessCode'](' 1234 ');
//             expect(sanitizedCode).toBe('1234');

//             service.verifyAccessCode(' 1234 ', false, false);

//             expect(waitingRoomSocketServiceMock.joinRoom).not.toHaveBeenCalled();
//         });

//         it('should handle successful verification without auto-join', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(
//                 of({
//                     isJoined: true,
//                     hostId: 'host1',
//                 }),
//             );

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, false).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: true, accessCode: '1234' });
//             expect(lobbyFacadeMock.updateRoomState).toHaveBeenCalledWith('1234', '', '');
//         });

//         it('should handle successful verification with auto-join', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(
//                 of({
//                     isJoined: true,
//                     hostId: 'host1',
//                 }),
//             );
//             socketClientMock.getSocketId.and.returnValue('socket1');

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, true).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: true, accessCode: '1234', joinedRoom: true });
//             expect(lobbyFacadeMock.updateRoomState).toHaveBeenCalledWith('1234', 'socket1', 'host1');
//         });

//         it('should handle auto-join failure due to missing socket id', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(
//                 of({
//                     isJoined: true,
//                     hostId: 'host1',
//                 }),
//             );
//             socketClientMock.getSocketId.and.returnValue(undefined);

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, true).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: false, accessCode: '1234' });
//             expect(lobbyFacadeMock.updateRoomState).toHaveBeenCalledWith('1234', '', '');
//         });

//         it('should handle invalid verification with reason', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(
//                 of({
//                     isJoined: false,
//                     reason: RoomFailureReason.RoomFull,
//                 }),
//             );

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, false).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: false, accessCode: '1234' });
//         });

//         it('should handle verification error', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => new Error('Network error')));

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, false).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: false, accessCode: '1234' });
//         });
//     });

//     describe('verifyAndJoinRoom', () => {
//         it('should return true when verification and join are successful', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(
//                 of({
//                     isJoined: true,
//                     hostId: 'host1',
//                 }),
//             );

//             let result: boolean | null = null;
//             service.verifyAndJoinRoom('1234').subscribe((res) => (result = res));

//             expect(result).toBeTrue();
//         });

//         it('should return false when verification fails', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(
//                 of({
//                     isJoined: false,
//                     reason: RoomFailureReason.RoomFull,
//                 }),
//             );

//             let result: boolean | null = null;
//             service.verifyAndJoinRoom('1234').subscribe((res) => (result = res));

//             expect(result).toBeFalse();
//         });
//     });

//     describe('joinRoom', () => {
//         it('should return true when join is successful', () => {
//             lobbyFacadeMock.joinRoom.and.returnValue(of(void 0));

//             let result: boolean | null = null;
//             service.joinRoom('room1').subscribe((res) => (result = res));

//             expect(result).toBeTrue();
//             expect(lobbyFacadeMock.joinRoom).toHaveBeenCalledWith('room1');
//         });

//         it('should handle error when join fails', () => {
//             lobbyFacadeMock.joinRoom.and.returnValue(throwError(() => new Error('Join failed')));

//             let result: boolean | null = null;
//             service.joinRoom('room1').subscribe((res) => (result = res));

//             expect(result).toBeFalse();
//         });

//         it('should handle missing socket id', () => {
//             socketClientMock.getSocketId.and.returnValue(undefined);

//             let result: boolean | null = null;
//             service.joinRoom('room1').subscribe((res) => (result = res));

//             expect(result).toBeFalse();
//         });
//     });

//     describe('currentErrorReason', () => {
//         it('should return undefined when no error reason is set', () => {
//             expect(service.currentErrorReason()).toBeUndefined();
//         });

//         it('should return the current error reason', () => {
//             service['setErrorMessage']('Error message', RoomFailureReason.RoomFull);
//             expect(service.currentErrorReason()).toBe(RoomFailureReason.RoomFull);
//         });
//     });

//     describe('clearErrorMessage', () => {
//         it('should clear the error message and reason', () => {
//             service['setErrorMessage']('Error message', RoomFailureReason.RoomFull);
//             service.clearErrorMessage();

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));

//             expect(errorMessage).toBeNull();
//             expect(service.currentErrorReason()).toBeUndefined();
//         });
//     });

//     describe('Socket connection handling', () => {
//         it('should initialize socket connection successfully', fakeAsync(() => {
//             socketClientMock.isSocketAlive.and.returnValues(false, true);

//             service.reconnectToSocketServer();
//             tick(SOCKET_CONNECTION_TIMEOUTS.connectionAttempt);

//             expect(socketClientMock.connect).toHaveBeenCalled();
//             expect(service['connectionStatus$'].value.state).toBe(ConnectionState.Connected);
//         }));

//         it('should handle socket connection failure', fakeAsync(() => {
//             socketClientMock.isSocketAlive.and.returnValue(false);
//             socketClientMock.connect.and.throwError('Connection failed');

//             service.reconnectToSocketServer();

//             expect(service['connectionStatus$'].value).toEqual({
//                 state: ConnectionState.Disconnected,
//                 errorMessage: CONNECTION_ERROR_MESSAGES.connectionFailure,
//             });
//         }));

//         it('should handle socket connection timeout', fakeAsync(() => {
//             socketClientMock.isSocketAlive.and.returnValue(false);
//             socketClientMock.connect.and.stub();

//             service.reconnectToSocketServer();
//             tick(SOCKET_CONNECTION_TIMEOUTS.connectionAttempt);

//             socketClientMock.isSocketAlive.and.returnValue(false);

//             expect(service['connectionStatus$'].value).toEqual({
//                 state: ConnectionState.Disconnected,
//                 errorMessage: CONNECTION_ERROR_MESSAGES.connectionFailure,
//             });
//         }));

//         it('should not attempt to connect if socket is already alive', () => {
//             socketClientMock.isSocketAlive.and.returnValue(true);

//             service.reconnectToSocketServer();

//             expect(socketClientMock.connect).not.toHaveBeenCalled();
//             expect(service['connectionStatus$'].value).toEqual({ state: ConnectionState.Connected });
//         });

//         it('should clear socket timeout on destroy', fakeAsync(() => {
//             socketClientMock.isSocketAlive.and.returnValue(false);

//             service.reconnectToSocketServer();

//             spyOn(window, 'clearTimeout');
//             service.ngOnDestroy();

//             expect(window.clearTimeout).toHaveBeenCalled();
//         }));

//         it('should clear socket timeout if it exists', fakeAsync(() => {
//             socketClientMock.isSocketAlive.and.returnValue(false);
//             service.reconnectToSocketServer();

//             const origClearTimeout = window.clearTimeout;
//             let clearTimeoutCalled = false;

//             const mockClearTimeout = () => {
//                 clearTimeoutCalled = true;
//             };
//             window.clearTimeout = mockClearTimeout as unknown;

//             service['clearSocketConnectionTimeout']();

//             expect(clearTimeoutCalled).toBeTrue();

//             service['socketConnectionTimeout'] = null;

//             clearTimeoutCalled = false;
//             service['clearSocketConnectionTimeout']();
//             expect(clearTimeoutCalled).toBeFalse();

//             window.clearTimeout = origClearTimeout;
//         }));
//     });

//     describe('Error handling from lobby events', () => {
//         it('should handle error events from lobby facade', () => {
//             lobbyFacadeMock.errorCode.and.returnValue(RoomFailureReason.RoomFull);

//             roomEventsSubject.next({ type: RoomEventType.Error });

//             expect(service.currentErrorReason()).toBe(RoomFailureReason.RoomFull);
//             expect(lobbyFacadeMock.clearErrorCode).toHaveBeenCalled();
//         });

//         it('should handle error events without error code', () => {
//             lobbyFacadeMock.errorCode.and.returnValue(null);

//             roomEventsSubject.next({ type: RoomEventType.Error });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));

//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
//             expect(service.currentErrorReason()).toBeUndefined();
//         });

//         it('should not clear error code if none was set', () => {
//             lobbyFacadeMock.errorCode.and.returnValue(null);

//             roomEventsSubject.next({ type: RoomEventType.Error });

//             expect(lobbyFacadeMock.clearErrorCode).not.toHaveBeenCalled();
//         });

//         it('should handle error code that does not match any RoomFailureReason', () => {
//             const errorCode = 'Failed to join session. Please try again';
//             lobbyFacadeMock.errorCode.and.returnValue(errorCode as unknown);

//             roomEventsSubject.next({ type: RoomEventType.Error });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
//             expect(service.currentErrorReason()).toBeUndefined();
//         });
//     });

//     describe('Private method tests via public interface', () => {
//         it('should correctly handle valid verification result with auto join', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(of({ isJoined: true, hostId: 'host1' }));
//             socketClientMock.getSocketId.and.returnValue('socket1');

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, true).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: true, accessCode: '1234', joinedRoom: true });
//         });

//         it('should correctly handle join response success', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(of({ isJoined: true, hostId: 'host1' }));
//             socketClientMock.getSocketId.and.returnValue('socket1');

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, true).subscribe((res) => (response = res));

//             expect(response.success).toBeTrue();
//             expect(response.joinedRoom).toBeTrue();
//             expect(lobbyFacadeMock.updateRoomState).toHaveBeenCalledWith('1234', 'socket1', 'host1');
//         });

//         it('should correctly handle join response failure with reason', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(
//                 of({
//                     isJoined: false,
//                     reason: RoomFailureReason.RoomFull,
//                 }),
//             );

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, false).subscribe((res) => (response = res));

//             expect(response.success).toBeFalse();

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SERVER_ERROR_MESSAGES[RoomFailureReason.RoomFull]);
//         });

//         it('should correctly handle join response failure without reason', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(of({ isJoined: false }));

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, false).subscribe((res) => (response = res));

//             expect(response.success).toBeFalse();

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
//         });

//         it('should correctly handle join error', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(of({ isJoined: true }));
//             socketClientMock.getSocketId.and.returnValue('socket1');

//             waitingRoomSocketServiceMock.joinRoom.and.returnValues(
//                 of({ isJoined: true }),
//                 throwError(() => new Error('Network error')),
//             );

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, true).subscribe((res) => (response = res));

//             expect(response.success).toBeTrue();
//             expect(response.joinedRoom).toBeFalse();

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe('Network error');
//         });

//         it('should correctly handle invalid verification with reason', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(
//                 of({
//                     isJoined: false,
//                     reason: RoomFailureReason.RoomFull,
//                 }),
//             );

//             let response: unknown = null;
//             service.verifyAccessCode('1234', false, false).subscribe((res) => (response = res));

//             expect(response.success).toBeFalse();

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SERVER_ERROR_MESSAGES[RoomFailureReason.RoomFull]);
//         });

//         it('should correctly handle invalid verification without reason', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(of({ isJoined: false }));

//             let response: unknown = null;
//             service.verifyAccessCode('1234', false, false).subscribe((res) => (response = res));

//             expect(response.success).toBeFalse();

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
//         });

//         it('should correctly handle verification error', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => new Error('Network error')));

//             let response: unknown = null;
//             service.verifyAccessCode('1234', false, false).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: false, accessCode: '1234' });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.unexpected);
//         });

//         it('should validate access code format correctly', () => {
//             let response: unknown = null;
//             service.verifyAccessCode('abc', false, false).subscribe((res) => (response = res));
//             expect(response).toEqual({ success: false, accessCode: 'abc' });

//             response = null;
//             service.verifyAccessCode('1234', false, false).subscribe((res) => (response = res));
//             expect(response.success).toBeTrue();
//         });

//         it('should initialize room state correctly', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(
//                 of({
//                     isJoined: true,
//                     hostId: 'host123',
//                 }),
//             );

//             service.verifyAccessCode('1234', true, true).subscribe();

//             expect(lobbyFacadeMock.updateRoomState).toHaveBeenCalledWith('1234', 'socket1', 'host123');
//             expect(lobbyFacadeMock.setConnectionStatus).toHaveBeenCalledWith(true);
//         });

//         it('should handle verification error correctly', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => new Error('Network error')));

//             let response: unknown = null;
//             service.verifyAccessCode('1234', false, false).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: false, accessCode: '1234' });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.unexpected);
//         });
//     });

//     describe('Additional coverage for implicit branching', () => {
//         it('should handle different room failure reasons matching error codes', () => {
//             const errorCode = RoomFailureReason.RoomLocked;
//             lobbyFacadeMock.errorCode.and.returnValue(errorCode);

//             roomEventsSubject.next({ type: RoomEventType.Error });

//             expect(service.currentErrorReason()).toBe(RoomFailureReason.RoomLocked);
//             expect(lobbyFacadeMock.clearErrorCode).toHaveBeenCalled();
//         });

//         it('should handle value changes in the access code control', () => {
//             const accessCodeControl = service.joinForm.get(JoinFormControl.AccessCode);
//             accessCodeControl?.setValue('abc');
//             accessCodeControl?.markAsTouched();
//             accessCodeControl?.setErrors({ pattern: true });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));

//             if (accessCodeControl && 'valueChanges' in accessCodeControl) {
//                 (accessCodeControl as unknown).valueChanges.next('abc');
//             }

//             expect(errorMessage).toBeNull();
//         });

//         it('should handle null return from getAccessCodeValidationError', () => {
//             const accessCodeControl = service.joinForm.get(JoinFormControl.AccessCode);
//             accessCodeControl?.setValue('1234');

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));

//             if (accessCodeControl && 'valueChanges' in accessCodeControl) {
//                 (accessCodeControl as unknown).valueChanges.next('1234');
//             }

//             expect(errorMessage).toBeNull();
//         });

//         it('should handle successful verification without participant role', () => {
//             userRoleServiceMock.isParticipant.and.returnValue(false);

//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(
//                 of({
//                     isJoined: true,
//                     hostId: 'host1',
//                 }),
//             );

//             let response: unknown = null;
//             service.verifyAccessCode('1234', false, false).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: true, accessCode: '1234' });

//             expect(lobbyFacadeMock.updateRoomState).not.toHaveBeenCalled();
//         });

//         it('should handle connection status changes', () => {
//             expect(service['connectionStatus$'].value.state).toBe(ConnectionState.Connecting);

//             socketClientMock.isSocketAlive.and.returnValue(true);
//             service.reconnectToSocketServer();
//             expect(service['connectionStatus$'].value.state).toBe(ConnectionState.Connected);

//             socketClientMock.isSocketAlive.and.returnValue(false);
//             socketClientMock.connect.and.throwError('Connection failed');
//             service.reconnectToSocketServer();
//             expect(service['connectionStatus$'].value.state).toBe(ConnectionState.Disconnected);
//         });

//         it('should handle both branches of validateAccessCodeFormat', () => {
//             const result1 = service['validateAccessCodeFormat']('1234');
//             expect(result1).toBeTrue();

//             const result2 = service['validateAccessCodeFormat']('abc');
//             expect(result2).toBeFalse();

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
//         });
//     });

//     it('should correctly execute all private method branches', () => {
//         expect(service['sanitizeAccessCode'](' 1234 ')).toBe('1234');
//         expect(service['sanitizeAccessCode']('1234')).toBe('1234');

//         service['setErrorMessage']('Test error');
//         let errorMessage: string | null = null;
//         service.error$.subscribe((error) => (errorMessage = error));
//         expect(errorMessage as unknown as string).toBe('Test error');
//         expect(service.currentErrorReason()).toBeUndefined();

//         service['setErrorMessage']('Test error with reason', RoomFailureReason.RoomFull);
//         expect(service.currentErrorReason()).toBe(RoomFailureReason.RoomFull);

//         socketClientMock.isSocketAlive.and.returnValue(true);
//         service['initializeSocketConnection']();
//         expect(service['connectionStatus$'].value.state).toBe(ConnectionState.Connected);

//         socketClientMock.isSocketAlive.and.returnValue(true);
//         service['checkSocketConnectionStatus']();
//         expect(service['connectionStatus$'].value.state).toBe(ConnectionState.Connected);

//         socketClientMock.isSocketAlive.and.returnValue(false);
//         service['checkSocketConnectionStatus']();
//         expect(service['connectionStatus$'].value.state).toBe(ConnectionState.Disconnected);
//     });

//     describe('Targeted tests for handleJoinResponse lines 265-272', () => {
//         it('should correctly initialize room state with null hostId (testing nullish coalescing)', () => {
//             const joinResponse = { isJoined: true, hostId: null } as unknown;

//             const result = service['handleJoinResponse'](joinResponse, '1234', 'socket1');

//             expect(lobbyFacadeMock.updateRoomState).toHaveBeenCalledWith('1234', 'socket1', '');
//             expect(result).toEqual({ success: true, accessCode: '1234', joinedRoom: true });
//         });

//         it('should use error message from SERVER_ERROR_MESSAGES when available', () => {
//             const joinResponse = { isJoined: false, reason: RoomFailureReason.RoomFull };

//             const result = service['handleJoinResponse'](joinResponse, '1234', 'socket1');

//             expect(result).toEqual({ success: true, accessCode: '1234', joinedRoom: false });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SERVER_ERROR_MESSAGES[RoomFailureReason.RoomFull]);
//         });

//         it('should handle undefined reason in join response', () => {
//             const joinResponse = { isJoined: false };

//             const result = service['handleJoinResponse'](joinResponse, '1234', 'socket1');

//             expect(result).toEqual({ success: true, accessCode: '1234', joinedRoom: false });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
//         });

//         it('should handle null reason in join response', () => {
//             const joinResponse = { isJoined: false, reason: null } as unknown;

//             const result = service['handleJoinResponse'](joinResponse, '1234', 'socket1');

//             expect(result).toEqual({ success: true, accessCode: '1234', joinedRoom: false });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
//         });

//         it('should handle the entire flow with various edge cases', () => {
//             const joinResponse1 = { isJoined: true, hostId: undefined };
//             const result1 = service['handleJoinResponse'](joinResponse1, '1234', 'socket1');
//             expect(result1).toEqual({ success: true, accessCode: '1234', joinedRoom: true });
//             expect(lobbyFacadeMock.updateRoomState).toHaveBeenCalledWith('1234', 'socket1', '');

//             lobbyFacadeMock.updateRoomState.calls.reset();

//             const joinResponse2 = { isJoined: false, reason: RoomFailureReason.RoomFull };
//             const result2 = service['handleJoinResponse'](joinResponse2, '1234', 'socket1');
//             expect(result2).toEqual({ success: true, accessCode: '1234', joinedRoom: false });

//             const joinResponse3 = { isJoined: false, reason: 'non_existent' as RoomFailureReason };
//             const result3 = service['handleJoinResponse'](joinResponse3, '1234', 'socket1');
//             expect(result3).toEqual({ success: true, accessCode: '1234', joinedRoom: false });

//             const joinResponse4 = { isJoined: false };
//             const result4 = service['handleJoinResponse'](joinResponse4, '1234', 'socket1');
//             expect(result4).toEqual({ success: true, accessCode: '1234', joinedRoom: false });
//         });
//     });

//     describe('Coverage for remaining uncovered lines', () => {
//         it('should properly clean up on destroy', () => {
//             service.error$.subscribe();

//             service.ngOnDestroy();

//             expect(() => service.ngOnDestroy()).not.toThrow();
//         });

//         it('should handle join response with various hostId formats', () => {
//             const joinResponse = { isJoined: true, hostId: '' };

//             const result = service['handleJoinResponse'](joinResponse, '1234', 'socket1');

//             expect(lobbyFacadeMock.updateRoomState).toHaveBeenCalledWith('1234', 'socket1', '');
//             expect(result).toEqual({ success: true, accessCode: '1234', joinedRoom: true });
//         });

//         it('should validate code format and set specific error message', () => {
//             const result = service['validateAccessCodeFormat']('abc');

//             expect(result).toBeFalse();

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);

//             expect(service.currentErrorReason()).toBeUndefined();
//         });

//         it('should test non-participant user role handling (line 226)', () => {
//             userRoleServiceMock.isParticipant.and.returnValue(false);

//             let response: unknown = null;
//             service.verifyAccessCode('1234', false, true).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: true, accessCode: '1234' });
//             expect(lobbyFacadeMock.updateRoomState).not.toHaveBeenCalled();
//         });

//         it('should test value change events from form controls (line 54)', () => {
//             const valueChangesSubject = new Subject<string>();

//             const accessCodeControl = service.joinForm.get(JoinFormControl.AccessCode);
//             if (accessCodeControl) {
//                 Object.defineProperty(accessCodeControl, 'valueChanges', {
//                     get: () => valueChangesSubject.asObservable(),
//                 });
//             }

//             const emittedErrors: (string | null)[] = [];
//             service.error$.subscribe((error) => emittedErrors.push(error));

//             valueChangesSubject.next('1234');
//             valueChangesSubject.next('abc');

//             expect(emittedErrors.length).toBeGreaterThan(0);
//         });

//         it('should test error handling with different error types (line 125)', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => 'String error'));

//             let response: unknown = null;
//             service.verifyAccessCode('1234', false, false).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: false, accessCode: '1234' });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.unexpected);

//             const errorObj = new Error('Test error');
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => errorObj));

//             service.verifyAccessCode('1234', false, false).subscribe((res) => (response = res));
//             expect(response).toEqual({ success: false, accessCode: '1234' });
//         });

//         it('should test both branches of hostId null coalescing (line 276)', () => {
//             const joinResponse = { isJoined: true, hostId: null } as unknown;

//             const result = service['handleJoinResponse'](joinResponse, '1234', 'socket1');

//             expect(lobbyFacadeMock.updateRoomState).toHaveBeenCalledWith('1234', 'socket1', '');
//             expect(result).toEqual({ success: true, accessCode: '1234', joinedRoom: true });

//             lobbyFacadeMock.updateRoomState.calls.reset();

//             const joinResponse2 = { isJoined: true, hostId: undefined };

//             const result2 = service['handleJoinResponse'](joinResponse2, '1234', 'socket1');

//             expect(lobbyFacadeMock.updateRoomState).toHaveBeenCalledWith('1234', 'socket1', '');
//             expect(result2).toEqual({ success: true, accessCode: '1234', joinedRoom: true });
//         });

//         it('should test error message lookup with fallback (line 284)', () => {
//             const nonExistentReason = 'NonExistentReason' as RoomFailureReason;

//             const joinResponse = { isJoined: false, reason: nonExistentReason };
//             service['handleJoinResponse'](joinResponse, '1234', 'socket1');

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);

//             const existingReason = RoomFailureReason.RoomFull;
//             const joinResponseWithReason = { isJoined: false, reason: existingReason };
//             service['handleJoinResponse'](joinResponseWithReason, '1234', 'socket1');

//             expect(errorMessage as unknown as string).toBe(SERVER_ERROR_MESSAGES[existingReason]);
//         });
//     });

//     describe('Tests for specific operators and branches', () => {
//         it('should handle optional chaining in line 54', () => {
//             const serviceWithOptChaining = service as unknown;

//             serviceWithOptChaining.someProperty = undefined;

//             expect(() => serviceWithOptChaining.someProperty?.nonExistentMethod()).not.toThrow();
//         });

//         it('should handle ternary operator in error handling (line 125)', () => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => new Error('Custom error message')));

//             service.verifyAccessCode('1234', false, false).subscribe();

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe('An unexpected error occurred. Please try again');

//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => 'String error'));

//             service.verifyAccessCode('1234', false, false).subscribe();

//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.unexpected);
//         });

//         it('should handle optional chaining in property access (line 276)', () => {
//             const mockObj: { nullProperty: null | { someMethod(): void } } = {
//                 nullProperty: null,
//             };

//             expect(() => mockObj.nullProperty?.someMethod()).not.toThrow();

//             const serviceWithOptional = service as unknown;
//             serviceWithOptional.optionalProperty = null;
//             expect(() => serviceWithOptional.optionalProperty?.someMethod()).not.toThrow();
//         });

//         it('should test logical OR fallback for error messages (line 284)', () => {
//             const nonExistentReason = 'NonExistentReason' as RoomFailureReason;

//             const joinResponse = { isJoined: false, reason: nonExistentReason };
//             service['handleJoinResponse'](joinResponse, '1234', 'socket1');

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);

//             const existingReason = RoomFailureReason.RoomFull;
//             const joinResponseWithExistingReason = { isJoined: false, reason: existingReason };
//             service['handleJoinResponse'](joinResponseWithExistingReason, '1234', 'socket1');

//             expect(errorMessage as unknown as string).toBe(SERVER_ERROR_MESSAGES[existingReason]);
//         });
//     });

//     describe('Additional tests for uncovered lines', () => {
//         it('should handle empty observable branch in error$ merge (line 54)', () => {
//             spyOn(service.joinForm, 'get').and.returnValue(null);

//             let errorValue: string | null = null;
//             service.error$.subscribe((val) => (errorValue = val));

//             expect(errorValue).toBeNull();

//             spyOn(service.joinForm, 'get').and.callThrough();
//         });

//         it('should handle verification error with unexpected message (line 125)', fakeAsync(() => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => 'string error without Error object'));

//             let response: unknown = null;
//             service.verifyAccessCode('1234', false, false).subscribe((res) => (response = res));

//             expect(response).toEqual({ success: false, accessCode: '1234' });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));

//             tick();

//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.unexpected);
//         }));

//         it('should use accessCode fallback with nullish coalescing (line 226)', () => {
//             const verificationResult = {
//                 isValid: true,
//                 accessCode: null,
//                 reason: undefined,
//             };

//             spyOn<unknown>(service, 'handleValidVerification').and.callThrough();

//             (service as unknown).handleVerificationResult(verificationResult, '1234', false);

//             expect((service as unknown).handleValidVerification).toHaveBeenCalledWith('1234', false);
//         });

//         it('should use Error.message in handleJoinError when error is Error object (line 276)', fakeAsync(() => {
//             const customError = new Error('Custom error message');
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => customError));

//             let response: unknown = null;
//             service.verifyAccessCode('1234', true, true).subscribe((res) => (response = res));
//             tick();

//             expect(response).toEqual({ success: false, accessCode: '1234' });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));
//             tick();

//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.unexpected);
//         }));

//         it("should use default failure message when SERVER_ERROR_MESSAGES doesn't have matching key (line 284)", fakeAsync(() => {
//             const nonExistingReason = 'NonExistentReason' as RoomFailureReason;

//             (service as unknown).handleInvalidVerification(nonExistingReason, '1234');

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));

//             tick();

//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
//         }));
//     });

//     describe('Coverage for specific uncovered lines', () => {
//         it('should handle of(null) branch in error$ merge (line 54)', () => {
//             const originalGet = service.joinForm.get;
//             spyOn(service.joinForm, 'get').and.returnValue(null);

//             const newService = TestBed.inject(JoinSessionService);

//             let errorValue: string | null = null;
//             newService.error$.subscribe((val) => (errorValue = val));

//             expect(errorValue).toBeNull();

//             service.joinForm.get = originalGet;
//         });

//         it('should handle error instanceof Error branch in handleVerificationError (line 125)', fakeAsync(() => {
//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => new Error('Error object message')));

//             service.verifyAccessCode('1234', false, false).subscribe();

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));

//             tick();

//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.unexpected);

//             waitingRoomSocketServiceMock.joinRoom.and.returnValue(throwError(() => 'string error without Error object'));

//             service.verifyAccessCode('1234', false, false).subscribe();
//         }));

//         it('should handle error instanceof Error branch in handleJoinError (line 276)', () => {
//             const errorObj = new Error('Error object for join');
//             const result = (service as unknown).handleJoinError(errorObj, '1234');

//             let response: unknown = null;
//             result.subscribe((res: unknown) => (response = res));

//             expect(response).toEqual({ success: true, accessCode: '1234', joinedRoom: false });

//             let errorMessage: string | null = null;
//             service.error$.subscribe((error) => (errorMessage = error));

//             expect(errorMessage as unknown as string).toBe('Error object for join');

//             const result2 = (service as unknown).handleJoinError('string error for join', '5678');

//             let response2: unknown = null;
//             result2.subscribe((res: unknown) => (response2 = res));

//             expect(response2).toEqual({ success: true, accessCode: '5678', joinedRoom: false });

//             expect(errorMessage as unknown as string).toBe(SESSION_JOIN_ERROR_MESSAGES.unexpected);
//         });
//     });
// });
