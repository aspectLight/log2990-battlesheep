// import { TestBed, fakeAsync, tick } from '@angular/core/testing';

// import { CONNECTION_ERROR_MESSAGES } from '@app/constants/network-errors.constants';
// import { SOCKET_CONNECTION_TIMEOUTS } from '@app/constants/network-socket.constants';
// import { ConnectionState } from '@app/enums/session.enum';
// import { SocketClientService } from '@app/services/socket-client/socket-client.service';
// import { ConnectionStatusService } from './connection-status.service';

// describe('ConnectionStatusService', () => {
//     let service: ConnectionStatusService;
//     let socketClientSpy: jasmine.SpyObj<SocketClientService>;

//     beforeEach(() => {
//         const spy = jasmine.createSpyObj('SocketClientService', ['isSocketAlive', 'connect', 'getSocketId']);

//         TestBed.configureTestingModule({
//             providers: [ConnectionStatusService, { provide: SocketClientService, useValue: spy }],
//         });

//         service = TestBed.inject(ConnectionStatusService);
//         socketClientSpy = TestBed.inject(SocketClientService) as jasmine.SpyObj<SocketClientService>;
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should initialize with connecting state', () => {
//         expect(service.connectionStatus$.getValue().state).toBe(ConnectionState.Connecting);
//     });

//     it('should return if socket is connected', () => {
//         socketClientSpy.isSocketAlive.and.returnValue(true);
//         expect(service.isSocketConnected()).toBe(true);

//         socketClientSpy.isSocketAlive.and.returnValue(false);
//         expect(service.isSocketConnected()).toBe(false);
//     });

//     it('should return socket ID', () => {
//         socketClientSpy.getSocketId.and.returnValue('test-socket-id');
//         expect(service.getSocketId()).toBe('test-socket-id');

//         socketClientSpy.getSocketId.and.returnValue(undefined);
//         expect(service.getSocketId()).toBe(null);
//     });

//     describe('initializeSocketConnection', () => {
//         it('should update state to connected if socket is already alive', () => {
//             socketClientSpy.isSocketAlive.and.returnValue(true);

//             service.initializeSocketConnection();

//             expect(service.connectionStatus$.getValue().state).toBe(ConnectionState.Connected);
//             expect(socketClientSpy.connect).not.toHaveBeenCalled();
//         });

//         it('should connect socket if not alive', () => {
//             socketClientSpy.isSocketAlive.and.returnValue(false);

//             service.initializeSocketConnection();

//             expect(service.connectionStatus$.getValue().state).toBe(ConnectionState.Connecting);
//             expect(socketClientSpy.connect).toHaveBeenCalled();
//         });

//         it('should set state to connected if socket becomes alive after timeout', fakeAsync(() => {
//             socketClientSpy.isSocketAlive.and.returnValues(false, true);

//             service.initializeSocketConnection();
//             tick(SOCKET_CONNECTION_TIMEOUTS.connectionAttempt);

//             expect(service.connectionStatus$.getValue().state).toBe(ConnectionState.Connected);
//         }));

//         it('should set state to disconnected if socket fails to connect', fakeAsync(() => {
//             socketClientSpy.isSocketAlive.and.returnValues(false, false);

//             service.initializeSocketConnection();
//             tick(SOCKET_CONNECTION_TIMEOUTS.connectionAttempt);

//             expect(service.connectionStatus$.getValue().state).toBe(ConnectionState.Disconnected);
//             expect(service.connectionStatus$.getValue().errorMessage).toBe(CONNECTION_ERROR_MESSAGES.connectionFailure);
//         }));

//         it('should handle errors during connection attempt', () => {
//             socketClientSpy.isSocketAlive.and.returnValue(false);
//             socketClientSpy.connect.and.throwError('Connection error');

//             service.initializeSocketConnection();

//             expect(service.connectionStatus$.getValue().state).toBe(ConnectionState.Disconnected);
//             expect(service.connectionStatus$.getValue().errorMessage).toBe(CONNECTION_ERROR_MESSAGES.connectionFailure);
//         });
//     });

//     describe('reconnectToSocketServer', () => {
//         it('should reset state to connecting and initialize connection', () => {
//             spyOn(service, 'initializeSocketConnection');

//             service.reconnectToSocketServer();

//             expect(service.connectionStatus$.getValue().state).toBe(ConnectionState.Connecting);
//             expect(service.initializeSocketConnection).toHaveBeenCalled();
//         });
//     });
// });
