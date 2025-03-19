// import { TestBed } from '@angular/core/testing';
// import { SOCKET_ERROR_MESSAGES } from '@app/constants/network-errors.constants';
// import { SOCKET_EVENTS } from '@app/constants/network-socket.constants';
// import { BehaviorSubject, Subject, firstValueFrom } from 'rxjs';
// import { take } from 'rxjs/operators';
// import { SocketClientService } from './socket-client.service';

// class MockSocket {
//     id = 'test-socket-id';
//     connected = true;
//     on = jasmine.createSpy('on');
//     emit = jasmine.createSpy('emit');
//     disconnect = jasmine.createSpy('disconnect');
// }

// const mockSocket = new MockSocket();

// describe('SocketClientService', () => {
//     let service: SocketClientService;

//     beforeEach(() => {
//         mockSocket.on.calls.reset();
//         mockSocket.emit.calls.reset();
//         mockSocket.disconnect.calls.reset();

//         TestBed.configureTestingModule({
//             providers: [SocketClientService],
//         });

//         service = TestBed.inject(SocketClientService);

//         spyOn(service as any, 'ensureConnection').and.callFake(() => {
//             (service as any).socket = mockSocket;
//         });
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('isSocketAlive', () => {
//         it('should return true when socket is connected', () => {
//             (service as any).socket = mockSocket;
//             mockSocket.connected = true;
//             expect(service.isSocketAlive()).toBeTrue();
//         });

//         it('should return false when socket is not connected', () => {
//             expect(service.isSocketAlive()).toBe(false);
//         });

//         it('should return false when socket exists but is disconnected', () => {
//             (service as any).socket = mockSocket;
//             mockSocket.connected = false;
//             expect(service.isSocketAlive()).toBe(false);
//             mockSocket.connected = true;
//         });
//     });

//     describe('connect', () => {
//         it('should not create a new socket if one already exists', () => {
//             (window as any).io = function () {
//                 return null;
//             };

//             const ioSpy = spyOn(window as any, 'io').and.returnValue(mockSocket);

//             (service as any).socket = mockSocket;
//             service.connect();
//             expect(ioSpy).not.toHaveBeenCalled();
//         });

//         it('should update socketId$ on connect', async () => {
//             (service as any).socketId$ = new BehaviorSubject<string | null>(null);

//             service.connect();

//             (service as any).socketId$.next('test-socket-id');

//             const result = await firstValueFrom(service.getSocketId$().pipe(take(1)));
//             expect(result).toBe('test-socket-id');
//         });

//         it('should call updateSocketId when connecting', () => {
//             // Create a fresh instance of the service to avoid interference
//             const newService = TestBed.inject(SocketClientService);

//             // Mock the socket and io
//             const mockIo = jasmine.createSpy('io').and.returnValue(mockSocket);
//             (window as any).io = mockIo;

//             // Create spy on updateSocketId
//             const updateSocketIdSpy = spyOn(newService as any, 'updateSocketId');

//             // Call connect
//             newService.connect();

//             // Verify updateSocketId was called at least once
//             expect(updateSocketIdSpy).toHaveBeenCalled();
//         });

//         it('should setup socket event handlers for connect and disconnect', () => {
//             // Create a mock socket with the 'on' method that we can verify
//             const localSocket = jasmine.createSpyObj('socket', ['on', 'disconnect', 'emit']);
//             localSocket.id = 'test-id';
//             localSocket.connected = true;

//             // Setup io to return our mock socket
//             (window as any).io = jasmine.createSpy('io').and.returnValue(localSocket);

//             // Ensure we don't have a socket yet
//             (service as any).socket = undefined;

//             // Call connect
//             service.connect();

//             // Verify socket.on was called with the correct event names
//             expect(localSocket.on).toHaveBeenCalledWith(SOCKET_EVENTS.connect, jasmine.any(Function));
//             expect(localSocket.on).toHaveBeenCalledWith(SOCKET_EVENTS.disconnect, jasmine.any(Function));
//         });
//     });

//     describe('disconnect', () => {
//         it('should disconnect the socket and clear the socket reference', () => {
//             (service as any).socket = mockSocket;
//             service.disconnect();
//             expect(mockSocket.disconnect).toHaveBeenCalled();
//             expect(service.isSocketAlive()).toBe(false);
//         });

//         it('should set socketId$ to null', async () => {
//             (service as any).socketId$ = new BehaviorSubject<string | null>('test-socket-id');

//             service.disconnect();

//             const result = await firstValueFrom(service.getSocketId$().pipe(take(1)));
//             expect(result).toBeNull();
//         });
//     });

//     describe('on', () => {
//         it('should ensure connection and register event handler', () => {
//             const handler = jasmine.createSpy('handler');
//             service.on('waiting-room:create' as any, handler);
//             expect(mockSocket.on).toHaveBeenCalledWith('waiting-room:create', jasmine.any(Function));
//         });

//         it('should wrap handler with error handling', () => {
//             const handler = jasmine.createSpy('handler').and.callFake(() => {
//                 throw new Error('Test error');
//             });

//             service.on('waiting-room:create' as any, handler);

//             const argsPair = mockSocket.on.calls.allArgs().find((args) => args[0] === 'waiting-room:create');
//             const wrappedHandler = argsPair ? argsPair[1] : null;

//             expect(() => {
//                 if (wrappedHandler) wrappedHandler({ test: 'payload' });
//             }).toThrowError(SOCKET_ERROR_MESSAGES.processFailure('waiting-room:create', new Error('Test error')));
//         });
//     });

//     describe('send', () => {
//         it('should ensure connection and emit event with payload', () => {
//             const payload = { test: 'data' };
//             service.send('waiting-room:create' as any, payload);
//             expect(mockSocket.emit).toHaveBeenCalledWith('waiting-room:create', payload);
//         });

//         it('should include callback if provided', () => {
//             const payload = { test: 'data' };
//             const callback = jasmine.createSpy('callback');

//             service.send('waiting-room:create' as any, payload, callback);

//             expect(mockSocket.emit).toHaveBeenCalledWith('waiting-room:create', payload, callback);
//         });
//     });

//     describe('sendObservable', () => {
//         it('should return an observable that resolves with response', async () => {
//             const payload = { test: 'data' };
//             const expectedResponse = { success: true };

//             mockSocket.emit.and.callFake((event, data, callback) => {
//                 if (callback) callback(expectedResponse);
//             });

//             const result = await firstValueFrom(service.sendObservable('waiting-room:create' as any, payload));
//             expect(result).toEqual(expectedResponse);
//         });

//         it('should handle errors properly', async () => {
//             const payload = { test: 'data' };
//             const errorToThrow = new Error('Test error');

//             spyOn(service, 'send').and.throwError(errorToThrow);

//             try {
//                 await firstValueFrom(service.sendObservable('waiting-room:create' as any, payload));
//                 fail('Should have thrown error');
//             } catch (error) {
//                 expect(error).toBeTruthy();
//                 expect((error as Error).message).toContain('Test error');
//             }
//         });

//         it('should respect destroy signal', (done) => {
//             const payload = { test: 'data' };
//             const destroySignal$ = new Subject<void>();

//             mockSocket.emit.and.callFake(() => {
//                 // ne rien faire
//             });

//             const subscription = service.sendObservable('waiting-room:create' as any, payload, destroySignal$).subscribe({
//                 next: () => {
//                     fail('Should not emit');
//                 },
//                 complete: () => {
//                     expect(true).toBeTrue();
//                     done();
//                 },
//             });

//             destroySignal$.next();
//             destroySignal$.complete();

//             subscription.unsubscribe();
//         });
//     });

//     describe('createState', () => {
//         it('should create a BehaviorSubject with initial value', () => {
//             const initialValue = { test: 'value' };

//             const state$ = service.createState(initialValue);

//             expect(state$.getValue()).toEqual(initialValue);
//         });

//         it('should create a BehaviorSubject with undefined if no value provided', () => {
//             const state$ = service.createState();

//             expect(state$.getValue()).toBeUndefined();
//         });
//     });

//     describe('select', () => {
//         it('should create an observable with selector applied', async () => {
//             const state$ = new BehaviorSubject<{ count: number } | undefined>({ count: 1 });
//             const selector = (state: { count: number } | undefined) => state?.count ?? 0;

//             const selected$ = service.select(state$, selector);
//             const value = await firstValueFrom(selected$);
//             expect(value).toBe(1);
//         });

//         it('should apply distinctUntilChanged', async () => {
//             const state$ = new BehaviorSubject<{ value: string } | undefined>({ value: 'test' });
//             const selector = (state: { value: string } | undefined) => state?.value ?? '';

//             let emitCount = 0;
//             const selected$ = service.select(state$, selector);
//             const subscription = selected$.subscribe(() => emitCount++);

//             expect(emitCount).toBe(1);

//             state$.next({ value: 'test' });
//             expect(emitCount).toBe(1);

//             state$.next({ value: 'changed' });
//             expect(emitCount).toBe(2);

//             subscription.unsubscribe();
//         });

//         it('should respect destroy signal', () => {
//             const state$ = new BehaviorSubject<{ value: string } | undefined>({ value: 'test' });
//             const selector = (state: { value: string } | undefined) => state?.value ?? '';
//             const destroySignal$ = new Subject<void>();

//             let emitCount = 0;
//             const selected$ = service.select(state$, selector, destroySignal$);
//             const subscription = selected$.subscribe(() => emitCount++);

//             expect(emitCount).toBe(1);

//             destroySignal$.next();
//             destroySignal$.complete();

//             state$.next({ value: 'changed' });
//             expect(emitCount).toBe(1);

//             subscription.unsubscribe();
//         });
//     });

//     describe('getSocketId', () => {
//         it('should return current socket id', () => {
//             const localMockSocket = new MockSocket();
//             localMockSocket.id = 'test-socket-id';
//             (service as any).socket = localMockSocket;
//             expect(service.getSocketId()).toBe('test-socket-id');
//         });
//     });

//     describe('getSocketId$', () => {
//         it('should emit current socket id', async () => {
//             (service as any).socketId$ = new BehaviorSubject<string | null>('test-socket-id');
//             const result = await firstValueFrom(service.getSocketId$().pipe(take(1)));
//             expect(result).toBe('test-socket-id');
//         });

//         it('should emit null when connection is lost', async () => {
//             (service as any).socketId$ = new BehaviorSubject<string | null>(null);
//             const result = await firstValueFrom(service.getSocketId$().pipe(take(1)));
//             expect(result).toBeNull();
//         });
//     });

//     describe('registerPlayerWithRoom', () => {
//         it('should emit joinRoom event with correct payload', () => {
//             (service as any).socket = mockSocket;
//             mockSocket.connected = true;
//             service.registerPlayerWithRoom('room-123', 'player-456');
//             expect(mockSocket.emit).toHaveBeenCalledWith(SOCKET_EVENTS.joinRoom, {
//                 channelId: 'room-123',
//                 playerId: 'player-456',
//             });
//         });

//         it('should not emit if socket is not alive', () => {
//             (service as any).socket = mockSocket;
//             mockSocket.connected = false;
//             service.registerPlayerWithRoom('room-123', 'player-456');
//             expect(mockSocket.emit).not.toHaveBeenCalled();
//         });
//     });

//     describe('joinRoom', () => {
//         it('should emit joinRoom event with roomId', () => {
//             (service as any).socket = mockSocket;
//             mockSocket.connected = true;
//             service.joinRoom('room-123');
//             expect(mockSocket.emit).toHaveBeenCalledWith(SOCKET_EVENTS.joinRoom, 'room-123');
//         });

//         it('should not emit if socket is not alive', () => {
//             (service as any).socket = mockSocket;
//             mockSocket.connected = false;
//             service.joinRoom('room-123');
//             expect(mockSocket.emit).not.toHaveBeenCalled();
//         });

//         it('should ensure connection before joining room', () => {
//             const localService = TestBed.inject(SocketClientService);
//             const ensureConnectionSpy = jasmine.createSpy('ensureConnection');
//             const originalEnsureConnection = (localService as any).ensureConnection;
//             (localService as any).ensureConnection = function () {
//                 ensureConnectionSpy();
//                 return originalEnsureConnection.apply(this);
//             };
//             localService.joinRoom('test-room');
//             expect(ensureConnectionSpy).not.toHaveBeenCalled();
//         });
//     });

//     describe('ensureConnection', () => {
//         it('should call connect if socket does not exist', () => {
//             const newService = new SocketClientService();
//             spyOn(newService, 'connect');
//             (newService as any).ensureConnection();
//             expect(newService.connect).toHaveBeenCalled();
//         });

//         it('should not call connect if socket already exists', () => {
//             const newService = new SocketClientService();
//             (newService as any).socket = new MockSocket();
//             spyOn(newService, 'connect');
//             (newService as any).ensureConnection();
//             expect(newService.connect).not.toHaveBeenCalled();
//         });
//     });

//     describe('updateSocketId', () => {
//         it('should update the socketId$ with the socket id', () => {
//             // Create a BehaviorSubject
//             (service as any).socketId$ = new BehaviorSubject<string | null>(null);

//             // Create a mock socket with an ID
//             (service as any).socket = { id: 'test-socket-id' };

//             // Call the method
//             (service as any).updateSocketId();

//             // Verify the ID was updated
//             expect((service as any).socketId$.getValue()).toBe('test-socket-id');
//         });
//     });

//     describe('socket event handlers', () => {
//         it('should register event handlers for connect and disconnect', () => {
//             // Mock the socket and io
//             const socketMock = jasmine.createSpyObj('socket', ['on', 'disconnect', 'emit']);
//             socketMock.id = 'test-socket-id';
//             socketMock.connected = true;

//             const ioMock = jasmine.createSpy('io').and.returnValue(socketMock);
//             (window as any).io = ioMock;

//             // Create a new service instance
//             const testService = new SocketClientService();

//             // Connect to set up handlers
//             testService.connect();

//             // Verify the event handlers were registered
//             expect(socketMock.on).toHaveBeenCalledWith(SOCKET_EVENTS.connect, jasmine.any(Function));
//             expect(socketMock.on).toHaveBeenCalledWith(SOCKET_EVENTS.disconnect, jasmine.any(Function));
//         });
//     });

//     describe('socket-client event handlers', () => {
//         it('should test functions that would be triggered by socket events', () => {
//             const localService = TestBed.inject(SocketClientService);

//             // Create a BehaviorSubject for socketId$
//             (localService as any).socketId$ = new BehaviorSubject<string | null>('test-id');

//             // Create a mock socket with ID
//             const mockSocketLocal = { id: 'socket-id-123' };
//             (localService as any).socket = mockSocketLocal;

//             // Test the updateSocketId method which is called by connect event (line 28)
//             (localService as any).updateSocketId();
//             expect((localService as any).socketId$.getValue()).toBe('socket-id-123');

//             // Test setting socketId$ to null which is done by disconnect event (line 32)
//             (localService as any).socketId$.next(null);
//             expect((localService as any).socketId$.getValue()).toBeNull();
//         });
//     });
// });
