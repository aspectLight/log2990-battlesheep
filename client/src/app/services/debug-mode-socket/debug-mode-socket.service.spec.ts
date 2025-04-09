/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { DebugModeChangedEventDto, DebugModeEventType, DebugModeToggleRequestDto, DebugModeToggleResponseDto } from '@common/dtos/debug-event.dto';
import { Subject, of } from 'rxjs';
import { DebugModeSocketService } from './debug-mode-socket.service';

fdescribe('DebugModeSocketService', () => {
    let service: DebugModeSocketService;
    let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

    beforeEach(() => {
        mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['sendObservable', 'on']);

        TestBed.configureTestingModule({
            providers: [DebugModeSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
        });

        service = TestBed.inject(DebugModeSocketService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('toggleDebugMode', () => {
        it('should call socketClient.sendObservable with correct parameters', () => {
            const channelId = 'channel123';
            const enabled = true;
            const payload: DebugModeToggleRequestDto = { channelId, enabled };
            const mockResponse: DebugModeToggleResponseDto = {
                success: true,
                debugModeEnabled: true,
            };

            mockSocketClientService.sendObservable.and.returnValue(of(mockResponse));

            const result = service.toggleDebugMode(channelId, enabled);

            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(DebugModeEventType.ToggleDebugMode, payload, jasmine.any(Subject));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('onDebugModeChanged', () => {
        it('should return an Observable that emits when debug mode changed events occur', (done) => {
            const mockEventData: DebugModeChangedEventDto = {
                channelId: 'channel123',
                debugModeEnabled: true,
            };

            // Mock the socket.on method in a simpler way
            mockSocketClientService.on.and.callFake((eventName, callback) => {
                // If it's the event we're interested in, immediately call the callback
                if (eventName === DebugModeEventType.DebugModeChanged) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (callback as any)(mockEventData);
                }
            });

            service.onDebugModeChanged().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(DebugModeEventType.DebugModeChanged, jasmine.any(Function));
                done();
            });
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy$ subject', () => {
            // Create spies for the destroy$ subject
            const destroyNextSpy = jasmine.createSpy('next');
            const destroyCompleteSpy = jasmine.createSpy('complete');

            // Replace methods with spies
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).destroy$.next = destroyNextSpy;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).destroy$.complete = destroyCompleteSpy;

            service.ngOnDestroy();

            expect(destroyNextSpy).toHaveBeenCalled();
            expect(destroyCompleteSpy).toHaveBeenCalled();
        });
    });
});
