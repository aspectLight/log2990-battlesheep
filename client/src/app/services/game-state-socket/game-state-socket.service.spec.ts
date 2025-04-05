// import { TestBed } from '@angular/core/testing';
// import { GridCoordinateDto } from '@common/dtos/board-event.dto';
// import {
//     CurrentPlayerChangedEventDto,
//     GameEndedEventDto,
//     GameEndReason,
//     GameSocketEvent,
//     NextPlayerChangedEventDto,
// } from '@common/dtos/game-event.dto';
// import { GameStateSocketService } from './game-state-socket.service';
// import { SocketClientService } from './socket-client.service';

// describe('GameStateSocketService', () => {
//     let service: GameStateSocketService;
//     let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

//     beforeEach(() => {
//         mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on']);

//         TestBed.configureTestingModule({
//             providers: [GameStateSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
//         });

//         service = TestBed.inject(GameStateSocketService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('onCurrentPlayerChanged', () => {
//         it('should return an Observable that emits when current player changed events occur', () => {
//             const mockPosition: GridCoordinateDto = { row: 1, col: 2 };
//             const mockEventData: CurrentPlayerChangedEventDto = {
//                 channelId: 'channel123',
//                 playerId: 'player123',
//                 possiblePositions: [mockPosition],
//             };

//             mockSocketClientService.on.and.callFake((event, handler) => {
//                 if (event === GameSocketEvent.CurrentPlayerChanged) {
//                     (handler as any)(mockEventData);
//                 }
//             });

//             service.onCurrentPlayerChanged().subscribe((data) => {
//                 expect(data).toEqual(mockEventData);
//                 expect(mockSocketClientService.on).toHaveBeenCalledWith(GameSocketEvent.CurrentPlayerChanged, jasmine.any(Function));
//             });
//         });
//     });

//     describe('onNextPlayerChanged', () => {
//         it('should return an Observable that emits when next player changed events occur', () => {
//             const mockEventData: NextPlayerChangedEventDto = {
//                 channelId: 'channel123',
//                 playerId: 'player123',
//             };

//             mockSocketClientService.on.and.callFake((event, handler) => {
//                 if (event === GameSocketEvent.NextPlayerChanged) {
//                     (handler as any)(mockEventData);
//                 }
//             });

//             service.onNextPlayerChanged().subscribe((data) => {
//                 expect(data).toEqual(mockEventData);
//                 expect(mockSocketClientService.on).toHaveBeenCalledWith(GameSocketEvent.NextPlayerChanged, jasmine.any(Function));
//             });
//         });
//     });

//     describe('onGameEnded', () => {
//         it('should return an Observable that emits when game ended events occur', () => {
//             const mockEventData: GameEndedEventDto = {
//                 channelId: 'channel123',
//                 winnerId: 'player123',
//                 reason: GameEndReason.Completed,
//             };

//             mockSocketClientService.on.and.callFake((event, handler) => {
//                 if (event === GameSocketEvent.GameEnded) {
//                     (handler as any)(mockEventData);
//                 }
//             });

//             service.onGameEnded().subscribe((data) => {
//                 expect(data).toEqual(mockEventData);
//                 expect(mockSocketClientService.on).toHaveBeenCalledWith(GameSocketEvent.GameEnded, jasmine.any(Function));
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
