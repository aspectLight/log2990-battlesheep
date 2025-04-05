// import { TestBed } from '@angular/core/testing';
// import { GameplayAction, PerformActionRequest } from '@app/interfaces/gameplay-action.interface';
// import { GameplayActionType, GameplayRequestActionDto } from '@common/dtos/gameplay-action.dto';
// import { GameplayActionMapperService } from './gameplay-action-mapper.service';

// describe('GameplayActionMapperService', () => {
//     let service: GameplayActionMapperService;

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [GameplayActionMapperService],
//         });
//         service = TestBed.inject(GameplayActionMapperService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should map action from DTO to domain', () => {
//         // Arrange
//         const dto: GameplayRequestActionDto = {
//             type: GameplayActionType.AttackPlayer,
//             targetPosition: { row: 1, col: 2 },
//         };

//         // Act
//         const result = service.mapAction(dto);

//         // Assert
//         expect(result).toEqual({
//             type: GameplayActionType.AttackPlayer,
//             targetPosition: { row: 1, col: 2 },
//         });
//     });

//     it('should map action from domain to DTO', () => {
//         // Arrange
//         const domain: GameplayAction = {
//             type: GameplayActionType.OpenDoor,
//             targetPosition: { row: 3, col: 4 },
//         };

//         // Act
//         const result = service.mapToDto(domain);

//         // Assert
//         expect(result).toEqual({
//             type: GameplayActionType.OpenDoor,
//             targetPosition: { row: 3, col: 4 },
//         });
//     });

//     it('should map available actions response from DTO to domain', () => {
//         // Arrange
//         const dto = {
//             actions: [
//                 {
//                     type: GameplayActionType.AttackPlayer,
//                     targetPosition: { row: 1, col: 2 },
//                 },
//                 {
//                     type: GameplayActionType.OpenDoor,
//                     targetPosition: { row: 3, col: 4 },
//                 },
//             ],
//         };

//         // Act
//         const result = service.mapAvailableActionsResponse(dto);

//         // Assert
//         expect(result).toEqual([
//             {
//                 type: GameplayActionType.AttackPlayer,
//                 targetPosition: { row: 1, col: 2 },
//             },
//             {
//                 type: GameplayActionType.OpenDoor,
//                 targetPosition: { row: 3, col: 4 },
//             },
//         ]);
//     });

//     it('should map raw response data to domain actions', () => {
//         // Arrange
//         const rawData = {
//             actions: [
//                 {
//                     type: GameplayActionType.AttackPlayer,
//                     targetPosition: { row: 1, col: 2 },
//                 },
//                 {
//                     type: GameplayActionType.OpenDoor,
//                     targetPosition: { row: 3, col: 4 },
//                 },
//             ],
//         };

//         // Act
//         const result = service.mapResponseData(rawData);

//         // Assert
//         expect(result).toEqual([
//             {
//                 type: GameplayActionType.AttackPlayer,
//                 targetPosition: { row: 1, col: 2 },
//             },
//             {
//                 type: GameplayActionType.OpenDoor,
//                 targetPosition: { row: 3, col: 4 },
//             },
//         ]);
//     });

//     it('should return empty array for invalid response data', () => {
//         // Act & Assert
//         expect(service.mapResponseData(null)).toEqual([]);
//         expect(service.mapResponseData({})).toEqual([]);
//         expect(service.mapResponseData({ actions: 'not an array' })).toEqual([]);
//     });

//     it('should map perform action request from domain to DTO', () => {
//         // Arrange
//         const request: PerformActionRequest = {
//             actionId: 'action-123',
//             playerId: 'player-1',
//             channelId: 'channel-1',
//             targetPosition: { row: 5, col: 6 },
//         };

//         // Act
//         const result = service.mapPerformActionRequestToDto(request);

//         // Assert
//         expect(result).toEqual({
//             actionId: 'action-123',
//             playerId: 'player-1',
//             channelId: 'channel-1',
//             targetPosition: { row: 5, col: 6 },
//         });
//     });

//     it('should create perform action request', () => {
//         // Arrange
//         const actionId = 'action-123';
//         const playerId = 'player-1';
//         const channelId = 'channel-1';
//         const targetPosition = { row: 5, col: 6 };

//         // Act
//         const result = service.createPerformActionRequest(actionId, playerId, channelId, targetPosition);

//         // Assert
//         expect(result).toEqual({
//             actionId,
//             playerId,
//             channelId,
//             targetPosition,
//         });
//     });
// });
