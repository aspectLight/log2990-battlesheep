// import { TestBed } from '@angular/core/testing';
// import { TimerEvent, TimerUpdateEventDto } from '@common/dtos/time-event.dto';
// import { SocketClientService } from './socket-client.service';
// import { TimerSocketService } from './timer-socket.service';

// describe('TimerSocketService', () => {
//     let service: TimerSocketService;
//     let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

//     beforeEach(() => {
//         mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on']);

//         TestBed.configureTestingModule({
//             providers: [TimerSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
//         });

//         service = TestBed.inject(TimerSocketService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('onTimerUpdated', () => {
//         it('should return an Observable that emits when timer update events occur', () => {
//             const mockEventData: TimerUpdateEventDto = {
//                 channelId: 'channel-123',
//                 timeRemaining: 60,
//             };

//             mockSocketClientService.on.and.callFake((event, handler) => {
//                 if (event === TimerEvent.Updated) {
//                     (handler as any)(mockEventData);
//                 }
//             });

//             service.onTimerUpdated().subscribe((data) => {
//                 expect(data).toEqual(mockEventData);
//                 expect(mockSocketClientService.on).toHaveBeenCalledWith(TimerEvent.Updated, jasmine.any(Function));
//             });
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should complete the destroy$ subject', () => {
//             spyOn((service as any).destroy$, 'next');
//             spyOn((service as any).destroy$, 'complete');

//             service.ngOnDestroy();

//             expect((service as any).destroy$.next).toHaveBeenCalled();
//             expect((service as any).destroy$.complete).toHaveBeenCalled();
//         });
//     });
// });
