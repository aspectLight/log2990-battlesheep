/* 
import { TestBed } from '@angular/core/testing';
import { GameplayAction, PerformActionRequest } from '@app/interfaces/action/gameplay-action.interface';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { AvailableActionsResponseDto, GameplayActionType, GameplayRequestActionDto } from '@common/dtos/gameplay-action.dto';
import { GameplayActionMapperService } from './gameplay-action-mapper.service';

fdescribe('GameplayActionMapperService', () => {
    let service: GameplayActionMapperService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [GameplayActionMapperService],
        });
        service = TestBed.inject(GameplayActionMapperService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('mapPosition', () => {
        it('should map GridCoordinateDto to GridCoordinate', () => {
            // Arrange
            const dto: GridCoordinateDto = { row: 3, col: 4 };

            // Act
            const result = service.mapPosition(dto);

            // Assert
            expect(result).toEqual({ row: 3, col: 4 });
        });
    });

    describe('mapPositionToDto', () => {
        it('should map GridCoordinate to GridCoordinateDto', () => {
            // Arrange
            const position: GridCoordinate = { row: 5, col: 7 };

            // Act
            const result = service.mapPositionToDto(position);

            // Assert
            expect(result).toEqual({ row: 5, col: 7 });
        });
    });

    describe('mapAction', () => {
        it('should map GameplayRequestActionDto to GameplayAction', () => {
            // Arrange
            const dto: GameplayRequestActionDto = {
                type: GameplayActionType.AttackPlayer,
                targetPosition: { row: 1, col: 2 },
            };

            // Act
            const result = service.mapAction(dto);

            // Assert
            expect(result).toEqual({
                type: GameplayActionType.AttackPlayer,
                targetPosition: { row: 1, col: 2 },
            });
        });
    });

    describe('mapToDto', () => {
        it('should map GameplayAction to GameplayRequestActionDto', () => {
            // Arrange
            const domain: GameplayAction = {
                type: GameplayActionType.ToggleDoor,
                targetPosition: { row: 3, col: 4 },
            };

            // Act
            const result = service.mapToDto(domain);

            // Assert
            expect(result).toEqual({
                type: GameplayActionType.ToggleDoor,
                targetPosition: { row: 3, col: 4 },
            });
        });
    });

    describe('mapAvailableActionsResponse', () => {
        it('should map AvailableActionsResponseDto to GameplayAction array', () => {
            // Arrange
            const dto: AvailableActionsResponseDto = {
                actions: [
                    {
                        type: GameplayActionType.AttackPlayer,
                        targetPosition: { row: 1, col: 2 },
                    },
                    {
                        type: GameplayActionType.ToggleDoor,
                        targetPosition: { row: 3, col: 4 },
                    },
                ],
            };

            // Act
            const result = service.mapAvailableActionsResponse(dto);

            // Assert
            expect(result).toEqual([
                {
                    type: GameplayActionType.AttackPlayer,
                    targetPosition: { row: 1, col: 2 },
                },
                {
                    type: GameplayActionType.ToggleDoor,
                    targetPosition: { row: 3, col: 4 },
                },
            ]);
        });

        it('should return empty array for null or undefined dto', () => {
            // Act & Assert
            expect(service.mapAvailableActionsResponse(null as unknown as AvailableActionsResponseDto)).toEqual([]);
            expect(service.mapAvailableActionsResponse(undefined as unknown as AvailableActionsResponseDto)).toEqual([]);
        });

        it('should return empty array for dto with no actions property', () => {
            // Arrange
            const dto = {} as AvailableActionsResponseDto;

            // Act
            const result = service.mapAvailableActionsResponse(dto);

            // Assert
            expect(result).toEqual([]);
        });

        it('should return empty array if actions is not an array', () => {
            // Arrange
            const dto = { actions: 'not an array' } as unknown as AvailableActionsResponseDto;

            // Act
            const result = service.mapAvailableActionsResponse(dto);

            // Assert
            expect(result).toEqual([]);
        });
    });

    describe('mapPerformActionRequestToDto', () => {
        it('should map PerformActionRequest to PerformActionRequestDto', () => {
            // Arrange
            const request: PerformActionRequest = {
                actionId: 'action-123',
                playerId: 'player-1',
                channelId: 'channel-1',
                targetPosition: { row: 5, col: 6 },
                type: GameplayActionType.AttackPlayer,
            };

            // Act
            const result = service.mapPerformActionRequestToDto(request);

            // Assert
            expect(result).toEqual({
                actionId: 'action-123',
                channelId: 'channel-1',
                targetPosition: { row: 5, col: 6 },
                actionType: GameplayActionType.AttackPlayer,
            });
        });
    });

    describe('createPerformActionRequest', () => {
        it('should create a PerformActionRequest with all required properties', () => {
            // Arrange
            const actionId = 'action-123';
            const playerId = 'player-1';
            const channelId = 'channel-1';
            const targetPosition: GridCoordinate = { row: 5, col: 6 };
            const actionType = GameplayActionType.ToggleDoor;

            // Act
            const result = service.createPerformActionRequest(actionId, playerId, channelId, targetPosition, actionType);

            // Assert
            expect(result).toEqual({
                actionId,
                playerId,
                channelId,
                targetPosition,
                type: actionType,
            });
        });
    });
});

*/
