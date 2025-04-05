// import { TestBed } from '@angular/core/testing';
// import { GameplayAction, PerformActionRequest } from '@app/interfaces/gameplay-action.interface';
// import { GameplayActionMapperService } from '@app/services/gameplay-action-mapper/gameplay-action-mapper.service';
// import { SocketClientService } from '@app/services/socket-client.service';
// import { GameplayActionSocketEvent, GameplayActionType } from '@common/dtos/gameplay-action.dto';
// import { GameplayActionSocketService } from './gameplay-action-socket.service';

// describe('GameplayActionSocketService', () => {
//     let service: GameplayActionSocketService;
//     let socketClientMock: jasmine.SpyObj<SocketClientService>;
//     let mapperMock: jasmine.SpyObj<GameplayActionMapperService>;

//     beforeEach(() => {
//         socketClientMock = jasmine.createSpyObj('SocketClientService', ['send', 'on']);
//         mapperMock = jasmine.createSpyObj('GameplayActionMapperService', [
//             'mapAction',
//             'mapToDto',
//             'mapAvailableActionsResponse',
//             'mapAvailableActionsUpdated',
//             'mapPerformActionRequestToDto',
//         ]);

//         TestBed.configureTestingModule({
//             providers: [
//                 GameplayActionSocketService,
//                 { provide: SocketClientService, useValue: socketClientMock },
//                 { provide: GameplayActionMapperService, useValue: mapperMock },
//             ],
//         });

//         service = TestBed.inject(GameplayActionSocketService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should send perform action event with correct payload', () => {
//         // Arrange
//         const request: PerformActionRequest = {
//             actionId: 'action-123',
//             playerId: 'player-1',
//             channelId: 'channel-1',
//             targetPosition: { row: 5, col: 10 },
//             actionType: GameplayActionType.AttackPlayer,
//         };

//         const mockDtoPayload = {
//             actionId: 'action-123',
//             playerId: 'player-1',
//             channelId: 'channel-1',
//             targetPosition: { row: 5, col: 10 },
//             actionType: GameplayActionType.AttackPlayer,
//         };

//         mapperMock.mapPerformActionRequestToDto.and.returnValue(mockDtoPayload);

//         // Act
//         service.performAction(request);

//         // Assert
//         expect(mapperMock.mapPerformActionRequestToDto).toHaveBeenCalledWith(request);
//         expect(socketClientMock.send).toHaveBeenCalledWith(GameplayActionSocketEvent.PerformAction, mockDtoPayload);
//     });

//     it('should not send perform action event when request is missing fields', () => {
//         // Arrange
//         const invalidRequest: PerformActionRequest = {
//             actionId: 'action-123',
//             playerId: 'player-1',
//             channelId: 'channel-1',
//             targetPosition: null as unknown,
//         };

//         // Act
//         service.performAction(invalidRequest);

//         // Assert
//         expect(socketClientMock.send).not.toHaveBeenCalled();
//     });

//     it('should register listener for available actions updates', () => {
//         // Arrange
//         const callbackCaptor: jasmine.Spy = jasmine.createSpy('callbackCaptor');
//         const mockDtoResponse = {
//             actions: [
//                 {
//                     type: GameplayActionType.AttackPlayer,
//                     targetPosition: { row: 1, col: 2 },
//                 },
//             ],
//         };

//         const mockMappedActions: GameplayAction[] = [
//             {
//                 type: GameplayActionType.AttackPlayer,
//                 targetPosition: { row: 1, col: 2 },
//             },
//         ];

//         mapperMock.mapAvailableActionsUpdated.and.returnValue(mockMappedActions);

//         // Capture the callback
//         socketClientMock.on.and.callFake((event, callback) => {
//             if (event === GameplayActionSocketEvent.AvailableActionsUpdated) {
//                 callbackCaptor.and.callFake(callback);
//             }
//             return socketClientMock;
//         });

//         // Subscribe to the observable
//         let receivedActions: GameplayAction[] | undefined;
//         service.getAvailableActionsUpdates().subscribe((actions) => {
//             receivedActions = actions;
//         });

//         // Act - simulate socket event
//         callbackCaptor(mockDtoResponse);

//         // Assert
//         expect(socketClientMock.on).toHaveBeenCalledWith(GameplayActionSocketEvent.AvailableActionsUpdated, jasmine.any(Function));
//         expect(mapperMock.mapAvailableActionsUpdated).toHaveBeenCalledWith(mockDtoResponse);
//         expect(receivedActions).toEqual(mockMappedActions);
//     });

//     it('should complete subject when destroyed', () => {
//         // Arrange
//         const completeSpy = jasmine.createSpy('complete');
//         const nextSpy = jasmine.createSpy('next');

//         // Get private destroy$ subject using any
//         const destroySubject = (service as unknown).destroy$;
//         destroySubject.subscribe({
//             complete: completeSpy,
//             next: nextSpy,
//         });

//         // Act
//         service.ngOnDestroy();

//         // Assert
//         expect(nextSpy).toHaveBeenCalled();
//         expect(completeSpy).toHaveBeenCalled();
//     });
// });
