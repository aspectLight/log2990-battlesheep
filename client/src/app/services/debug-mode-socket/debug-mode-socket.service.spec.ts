// import { TestBed } from '@angular/core/testing';
// import { SocketClientService } from '@app/services/socket-client/socket-client.service';
// import { DebugModeChangedEventDto, DebugModeEventType, DebugModeToggleRequestDto, DebugModeToggleResponseDto } from '@common/dtos/debug-event.dto';
// import { Subject, of } from 'rxjs';
// import { DebugModeSocketService } from './debug-mode-socket.service';

// describe('DebugModeSocketService', () => {
//     let service: DebugModeSocketService;
//     let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

//     beforeEach(() => {
//         mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['sendObservable', 'on']);

//         TestBed.configureTestingModule({
//             providers: [DebugModeSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
//         });

//         service = TestBed.inject(DebugModeSocketService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('toggleDebugMode', () => {
//         it('should call socketClient.sendObservable with correct parameters', () => {
//             const channelId = 'channel123';
//             const enabled = true;
//             const payload: DebugModeToggleRequestDto = { channelId, enabled };
//             const mockResponse: DebugModeToggleResponseDto = {
//                 success: true,
//                 debugModeEnabled: true,
//             };

//             mockSocketClientService.sendObservable.and.returnValue(of(mockResponse));

//             const result = service.toggleDebugMode(channelId, enabled);

//             expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(DebugModeEventType.ToggleDebugMode, payload, jasmine.any(Subject));

//             result.subscribe((response) => {
//                 expect(response).toEqual(mockResponse);
//             });
//         });
//     });

//     describe('onDebugModeChanged', () => {
//         it('should return an Observable that emits when debug mode changed events occur', () => {
//             const mockEventData: DebugModeChangedEventDto = {
//                 channelId: 'channel123',
//                 debugModeEnabled: true,
//             };

//             mockSocketClientService.on.and.callFake((event, handler) => {
//                 if (event === DebugModeEventType.DebugModeChanged) {
//                     (handler as unknown)(mockEventData);
//                 }
//             });

//             service.onDebugModeChanged().subscribe((data) => {
//                 expect(data).toEqual(mockEventData);
//                 expect(mockSocketClientService.on).toHaveBeenCalledWith(DebugModeEventType.DebugModeChanged, jasmine.any(Function));
//             });
//         });
//     });

//     describe('isDebugModeEnabled', () => {
//         it('should return true when response is successful and debug mode is enabled', () => {
//             const successResponse: DebugModeToggleResponseDto = {
//                 success: true,
//                 debugModeEnabled: true,
//             };

//             const result = service.isDebugModeEnabled(successResponse);

//             expect(result).toBe(true);
//         });

//         it('should return false when response is successful but debug mode is not enabled', () => {
//             const successButDisabledResponse: DebugModeToggleResponseDto = {
//                 success: true,
//                 debugModeEnabled: false,
//             };

//             const result = service.isDebugModeEnabled(successButDisabledResponse);

//             expect(result).toBe(false);
//         });

//         it('should return false when response is not successful', () => {
//             const unsuccessfulResponse: DebugModeToggleResponseDto = {
//                 success: false,
//                 debugModeEnabled: true,
//             };

//             const result = service.isDebugModeEnabled(unsuccessfulResponse);

//             expect(result).toBe(false);
//         });

//         it('should return false when debugModeEnabled is undefined', () => {
//             const undefinedResponse: DebugModeToggleResponseDto = {
//                 success: true,
//             };

//             const result = service.isDebugModeEnabled(undefinedResponse);

//             expect(result).toBe(false);
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should complete the destroy$ subject', () => {
//             spyOn((service as unknown).destroy$, 'next');
//             spyOn((service as unknown).destroy$, 'complete');

//             service.ngOnDestroy();

//             expect((service as unknown).destroy$.next).toHaveBeenCalled();
//             expect((service as unknown).destroy$.complete).toHaveBeenCalled();
//         });
//     });
// });
