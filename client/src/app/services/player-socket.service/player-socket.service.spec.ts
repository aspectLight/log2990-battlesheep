// import { TestBed } from '@angular/core/testing';
// import { Observable, Subject } from 'rxjs';

// import { Position } from '@app/interfaces/game.interface';

// import { GridCoordinateDto } from '@common/dtos/board-event.dto';
// import {
//     MovementCompletionDto,
//     PlayerAbandonmentEventDto,
//     PlayerAbandonmentRequestDto,
//     PlayerAbandonmentResponseDto,
//     PlayerAttributeUpdatedEventDto,
//     PlayerEndTurnRequestDto,
//     PlayerEndTurnResponseDto,
//     PlayerMovementRequestDto,
//     PlayerMovementResponseDto,
//     PlayerPositionEventDto,
//     PlayerSocketEvent,
//     PositionUpdateType,
// } from '@common/dtos/player-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';

// import { PlayerSocketService } from './player-socket.service';
// import { SocketClientService } from './socket-client.service';

// describe('PlayerSocketService', () => {
//     let service: PlayerSocketService;
//     let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

//     beforeEach(() => {
//         mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on', 'sendObservable']);

//         TestBed.configureTestingModule({
//             providers: [PlayerSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
//         });

//         service = TestBed.inject(PlayerSocketService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('abandonGame', () => {
//         it('should send abandonment request and return response observable', () => {
//             const channelId = 'test-channel';
//             const playerId = 'test-player';
//             const expectedRequest: PlayerAbandonmentRequestDto = {
//                 channelId,
//                 playerId,
//             };
//             const mockResponse: PlayerAbandonmentResponseDto = {
//                 channelId,
//                 success: true,
//                 playerId,
//             };
//             const mockResponseObservable = new Observable<PlayerAbandonmentResponseDto>((observer) => {
//                 observer.next(mockResponse);
//                 observer.complete();
//             });

//             mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

//             const result = service.abandonGame(channelId, playerId);

//             expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(PlayerSocketEvent.Abandon, expectedRequest, jasmine.any(Subject));

//             result.subscribe((response) => {
//                 expect(response).toEqual(mockResponse);
//             });
//         });
//     });

//     describe('endTurn', () => {
//         it('should send end turn request and return response observable', () => {
//             const channelId = 'test-channel';
//             const playerId = 'test-player';
//             const expectedRequest: PlayerEndTurnRequestDto = {
//                 channelId,
//                 playerId,
//             };
//             const mockResponse: PlayerEndTurnResponseDto = {
//                 success: true,
//             };
//             const mockResponseObservable = new Observable<PlayerEndTurnResponseDto>((observer) => {
//                 observer.next(mockResponse);
//                 observer.complete();
//             });

//             mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

//             const result = service.endTurn(channelId, playerId);

//             expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(PlayerSocketEvent.EndTurn, expectedRequest, jasmine.any(Subject));

//             result.subscribe((response) => {
//                 expect(response).toEqual(mockResponse);
//             });
//         });
//     });

//     describe('moveToPosition', () => {
//         it('should send movement request and return response observable', () => {
//             const channelId = 'test-channel';
//             const destination: Position = { row: 5, col: 10 };
//             const expectedRequest: PlayerMovementRequestDto = {
//                 channelId,
//                 destination,
//             };
//             const mockResponse: PlayerMovementResponseDto = {
//                 success: true,
//             };
//             const mockResponseObservable = new Observable<PlayerMovementResponseDto>((observer) => {
//                 observer.next(mockResponse);
//                 observer.complete();
//             });

//             mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

//             const result = service.moveToPosition(channelId, destination);

//             expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(
//                 PlayerSocketEvent.MoveToPosition,
//                 expectedRequest,
//                 jasmine.any(Subject),
//             );

//             result.subscribe((response) => {
//                 expect(response).toEqual(mockResponse);
//             });
//         });
//     });

//     describe('onPlayerAbandonmentUpdated', () => {
//         it('should return an Observable that emits when player abandonment events occur', () => {
//             const mockEventData: PlayerAbandonmentEventDto = {
//                 playerId: 'player-123',
//                 channelId: 'channel-123',
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 50,
//                     [Attribute.Attack]: 25,
//                     [Attribute.Defense]: 20,
//                 },
//                 hasAbandoned: true,
//             };

//             mockSocketClientService.on.and.callFake((event, handler) => {
//                 if (event === PlayerSocketEvent.AbandonmentUpdated) {
//                     (handler as any)(mockEventData);
//                 }
//             });

//             service.onPlayerAbandonmentUpdated().subscribe((data) => {
//                 expect(data).toEqual(mockEventData);
//                 expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.AbandonmentUpdated, jasmine.any(Function));
//             });
//         });
//     });

//     describe('onPlayerPositionUpdated', () => {
//         it('should return an Observable that emits when player position events occur', () => {
//             const mockPosition: GridCoordinateDto = { row: 3, col: 4 };
//             const mockEventData: PlayerPositionEventDto = {
//                 channelId: 'channel-123',
//                 playerId: 'player-123',
//                 positionUpdate: mockPosition,
//                 updateType: PositionUpdateType.Movement,
//             };

//             mockSocketClientService.on.and.callFake((event, handler) => {
//                 if (event === PlayerSocketEvent.PositionUpdated) {
//                     (handler as any)(mockEventData);
//                 }
//             });

//             service.onPlayerPositionUpdated().subscribe((data) => {
//                 expect(data).toEqual(mockEventData);
//                 expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.PositionUpdated, jasmine.any(Function));
//             });
//         });
//     });

//     describe('onMovementComplete', () => {
//         it('should return an Observable that emits when movement completion events occur', () => {
//             const mockFinalPosition: GridCoordinateDto = { row: 5, col: 6 };
//             const mockPossiblePositions: GridCoordinateDto[] = [
//                 { row: 4, col: 6 },
//                 { row: 5, col: 5 },
//                 { row: 6, col: 6 },
//                 { row: 5, col: 7 },
//             ];
//             const mockEventData: MovementCompletionDto = {
//                 channelId: 'channel-123',
//                 playerId: 'player-123',
//                 finalPosition: mockFinalPosition,
//                 possiblePositions: mockPossiblePositions,
//             };

//             mockSocketClientService.on.and.callFake((event, handler) => {
//                 if (event === PlayerSocketEvent.MovementComplete) {
//                     (handler as any)(mockEventData);
//                 }
//             });

//             service.onMovementComplete().subscribe((data) => {
//                 expect(data).toEqual(mockEventData);
//                 expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.MovementComplete, jasmine.any(Function));
//             });
//         });
//     });

//     describe('onPlayerAttributeUpdated', () => {
//         it('should return an Observable that emits when player attribute events occur', () => {
//             const mockEventData: PlayerAttributeUpdatedEventDto = {
//                 channelId: 'channel-123',
//                 playerId: 'player-123',
//                 attributeType: Attribute.Health,
//                 newValue: 75,
//             };

//             mockSocketClientService.on.and.callFake((event, handler) => {
//                 if (event === PlayerSocketEvent.AttributeUpdated) {
//                     (handler as any)(mockEventData);
//                 }
//             });

//             service.onPlayerAttributeUpdated().subscribe((data) => {
//                 expect(data).toEqual(mockEventData);
//                 expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, jasmine.any(Function));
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
