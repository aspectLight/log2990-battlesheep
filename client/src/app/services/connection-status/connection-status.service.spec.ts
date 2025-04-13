/* eslint-disable max-lines */
import { TestBed, fakeAsync, tick } from '@angular/core/testing';

import { CONNECTION_ERROR_MESSAGES } from '@app/constants/network-errors.constants';
import { SOCKET_CONNECTION_TIMEOUTS } from '@app/constants/network-socket.constants';
import { ConnectionState } from '@app/enums/session.enum';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { firstValueFrom } from 'rxjs';
import { ConnectionStatusService } from './connection-status.service';

fdescribe('ConnectionStatusService', () => {
    let service: ConnectionStatusService;
    let socketClientSpy: jasmine.SpyObj<SocketClientService>;

    beforeEach(() => {
        const spy = jasmine.createSpyObj('SocketClientService', ['isSocketAlive', 'connect', 'getSocketId']);

        TestBed.configureTestingModule({
            providers: [ConnectionStatusService, { provide: SocketClientService, useValue: spy }],
        });

        service = TestBed.inject(ConnectionStatusService);
        socketClientSpy = TestBed.inject(SocketClientService) as jasmine.SpyObj<SocketClientService>;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should initialize with connecting state', () => {
        expect((service as any).connectionStatus$.getValue().state).toBe(ConnectionState.Connecting);
    });

    it('should return if socket is connected', () => {
        socketClientSpy.isSocketAlive.and.returnValue(true);
        expect(service.isSocketConnected()).toBe(true);

        socketClientSpy.isSocketAlive.and.returnValue(false);
        expect(service.isSocketConnected()).toBe(false);
    });

    it('should return socket ID', () => {
        socketClientSpy.getSocketId.and.returnValue('test-socket-id');
        expect(service.getSocketId()).toBe('test-socket-id');

        socketClientSpy.getSocketId.and.returnValue(undefined);
        expect(service.getSocketId()).toBe(null);
    });

    it('should return connection status subject', async () => {
        // Arrange
        const expectedValue = { state: ConnectionState.Connecting };

        // Act
        const result = service.getConnectionStatus();
        const emittedValue = await firstValueFrom(result);

        // Assert
        expect(emittedValue).toEqual(expectedValue);
    });

    describe('initializeSocketConnection', () => {
        it('should update state to connected if socket is already alive', () => {
            socketClientSpy.isSocketAlive.and.returnValue(true);

            (service as any).initializeSocketConnection();

            expect((service as any).connectionStatus$.getValue().state).toBe(ConnectionState.Connected);
            expect(socketClientSpy.connect).not.toHaveBeenCalled();
        });

        it('should connect socket if not alive', () => {
            socketClientSpy.isSocketAlive.and.returnValue(false);

            (service as any).initializeSocketConnection();

            expect((service as any).connectionStatus$.getValue().state).toBe(ConnectionState.Connecting);
            expect(socketClientSpy.connect).toHaveBeenCalled();
        });

        it('should set state to connected if socket becomes alive after timeout', fakeAsync(() => {
            socketClientSpy.isSocketAlive.and.returnValues(false, true);

            (service as any).initializeSocketConnection();
            tick(SOCKET_CONNECTION_TIMEOUTS.connectionAttempt);

            expect((service as any).connectionStatus$.getValue().state).toBe(ConnectionState.Connected);
        }));

        it('should set state to disconnected if socket fails to connect', fakeAsync(() => {
            socketClientSpy.isSocketAlive.and.returnValues(false, false);

            (service as any).initializeSocketConnection();
            tick(SOCKET_CONNECTION_TIMEOUTS.connectionAttempt);

            expect((service as any).connectionStatus$.getValue().state).toBe(ConnectionState.Disconnected);
            expect((service as any).connectionStatus$.getValue().errorMessage).toBe(CONNECTION_ERROR_MESSAGES.connectionFailure);
        }));

        it('should handle errors during connection attempt', () => {
            socketClientSpy.isSocketAlive.and.returnValue(false);
            socketClientSpy.connect.and.throwError('Connection error');

            (service as any).initializeSocketConnection();

            expect((service as any).connectionStatus$.getValue().state).toBe(ConnectionState.Disconnected);
            expect((service as any).connectionStatus$.getValue().errorMessage).toBe(CONNECTION_ERROR_MESSAGES.connectionFailure);
        });

        it('should clear timeout on new initialization', fakeAsync(() => {
            // Set up spying on clearTimeout
            const originalClearTimeout = window.clearTimeout;
            const clearTimeoutSpy = jasmine.createSpy('clearTimeout');
            window.clearTimeout = clearTimeoutSpy;

            try {
                // First call will set a timeout
                socketClientSpy.isSocketAlive.and.returnValue(false);
                (service as any).initializeSocketConnection();

                // Second call should clear the timeout from the first call
                (service as any).initializeSocketConnection();

                // Verify clearTimeout was called
                expect(clearTimeoutSpy).toHaveBeenCalled();
            } finally {
                // Restore original clearTimeout
                window.clearTimeout = originalClearTimeout;
            }
        }));
    });

    describe('reconnectToSocketServer', () => {
        it('should reset state to connecting and initialize connection', () => {
            spyOn<any>(service, 'initializeSocketConnection');

            service.reconnectToSocketServer();

            expect((service as any).connectionStatus$.getValue().state).toBe(ConnectionState.Connecting);
            expect((service as any).initializeSocketConnection).toHaveBeenCalled();
        });
    });

    describe('ngOnDestroy', () => {
        it('should clear timeout and complete observables', fakeAsync(() => {
            // Setup a timeout
            socketClientSpy.isSocketAlive.and.returnValue(false);
            (service as any).initializeSocketConnection();

            // Spy on complete methods
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const destroyNextSpy = jasmine.createSpy('next');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const destroyCompleteSpy = jasmine.createSpy('complete');

            // Replace the methods with spies
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any)['destroy$'].next = destroyNextSpy;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any)['destroy$'].complete = destroyCompleteSpy;

            const statusCompleteSpy = spyOn((service as any).connectionStatus$, 'complete');

            // Call ngOnDestroy
            service.ngOnDestroy();

            // Verify no timeout error when advancing time
            expect(() => {
                tick(SOCKET_CONNECTION_TIMEOUTS.connectionAttempt);
            }).not.toThrow();

            // Verify subjects were completed
            expect(destroyNextSpy).toHaveBeenCalled();
            expect(destroyCompleteSpy).toHaveBeenCalled();
            expect(statusCompleteSpy).toHaveBeenCalled();
        }));
    });
});
