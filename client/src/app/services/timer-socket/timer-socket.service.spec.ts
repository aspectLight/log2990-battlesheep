/* 
import { TestBed } from '@angular/core/testing';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { TimerEvent, TimerPausedEventDto, TimerResumedEventDto, TimerUpdateEventDto } from '@common/dtos/time-event.dto';
import { TimerSocketService } from './timer-socket.service';

fdescribe('TimerSocketService', () => {
    let service: TimerSocketService;
    let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

    beforeEach(() => {
        mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on']);

        TestBed.configureTestingModule({
            providers: [TimerSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
        });

        service = TestBed.inject(TimerSocketService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('onTimerUpdated', () => {
        it('should return an Observable that emits when timer update events occur', () => {
            const mockEventData: TimerUpdateEventDto = {
                channelId: 'channel-123',
                timeRemaining: 60,
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === TimerEvent.Updated) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onTimerUpdated().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(TimerEvent.Updated, jasmine.any(Function));
            });
        });
    });

    describe('onTimerPaused', () => {
        it('should return an Observable that emits when timer paused events occur', () => {
            const mockEventData: TimerPausedEventDto = {
                channelId: 'channel-123',
                timeRemaining: 30,
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === TimerEvent.Paused) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onTimerPaused().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(TimerEvent.Paused, jasmine.any(Function));
            });
        });
    });

    describe('onTimerResumed', () => {
        it('should return an Observable that emits when timer resumed events occur', () => {
            const mockEventData: TimerResumedEventDto = {
                channelId: 'channel-123',
                timeRemaining: 30,
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === TimerEvent.Resumed) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onTimerResumed().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(TimerEvent.Resumed, jasmine.any(Function));
            });
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy$ subject', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn((service as any).destroy$, 'next');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn((service as any).destroy$, 'complete');

            service.ngOnDestroy();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).destroy$.next).toHaveBeenCalled();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).destroy$.complete).toHaveBeenCalled();
        });
    });
});

*/
