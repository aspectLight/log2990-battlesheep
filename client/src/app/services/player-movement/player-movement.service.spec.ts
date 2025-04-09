import { TestBed } from '@angular/core/testing';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldMapData } from '@app/interfaces/game/game-state.interface';
import { MovementPathValidationResult } from '@app/interfaces/movement/path.interface';
import { MovementCalculatorService } from '@app/services/movement-calculator/movement-calculator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { TileType } from '@common/enums/tile.enum';
import { PlayerMovementService } from './player-movement.service';

fdescribe('PlayerMovementService', () => {
    let service: PlayerMovementService;
    let movementCalculatorMock: jasmine.SpyObj<MovementCalculatorService>;

    const mockPlayerId = 'player1';
    const mockPlayerPosition: GridCoordinate = { row: 1, col: 1 };
    const mockDestination: GridCoordinate = { row: 2, col: 2 };
    const mockPath: GridCoordinate[] = [
        { row: 1, col: 1 },
        { row: 1, col: 2 },
        { row: 2, col: 2 },
    ];

    const createMockWorldMap = (hasAbandoned = false): WorldMapData => ({
        terrain: [
            [{ type: TileType.Grass }, { type: TileType.Grass }, { type: TileType.Grass }],
            [{ type: TileType.Grass }, { type: TileType.Grass }, { type: TileType.Grass }],
            [{ type: TileType.Grass }, { type: TileType.Grass }, { type: TileType.Grass }],
        ],
        objects: [],
        participants: [
            {
                id: mockPlayerId,
                name: 'Player 1',
                position: mockPlayerPosition,
                hasAbandoned,
                attributes: {
                    [Attribute.Speed]: 5,
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 3,
                    [Attribute.Defense]: 2,
                },
            },
            {
                id: 'player2',
                name: 'Player 2',
                position: { row: 3, col: 3 },
                hasAbandoned: false,
                attributes: {
                    [Attribute.Speed]: 5,
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 3,
                    [Attribute.Defense]: 2,
                },
            },
        ],
    });

    beforeEach(() => {
        movementCalculatorMock = jasmine.createSpyObj('MovementCalculatorService', ['calculatePossibleMoves', 'findPath']);

        TestBed.configureTestingModule({
            providers: [PlayerMovementService, { provide: MovementCalculatorService, useValue: movementCalculatorMock }],
        });

        service = TestBed.inject(PlayerMovementService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('calculatePossibleMovesForPlayer', () => {
        it('should return empty array if player is not found', () => {
            // Arrange
            const worldMap = createMockWorldMap();
            const nonExistentPlayerId = 'nonExistentPlayer';

            // Act
            const result = service.calculatePossibleMovesForPlayer(worldMap, nonExistentPlayerId);

            // Assert
            expect(result).toEqual([]);
            expect(movementCalculatorMock.calculatePossibleMoves).not.toHaveBeenCalled();
        });

        it('should return empty array if player has abandoned', () => {
            // Arrange
            const worldMap = createMockWorldMap(true);

            // Act
            const result = service.calculatePossibleMovesForPlayer(worldMap, mockPlayerId);

            // Assert
            expect(result).toEqual([]);
            expect(movementCalculatorMock.calculatePossibleMoves).not.toHaveBeenCalled();
        });

        it('should call movement calculator with correct parameters and return result', () => {
            // Arrange
            const worldMap = createMockWorldMap();
            const expectedPositions: GridCoordinate[] = [
                { row: 1, col: 2 },
                { row: 2, col: 1 },
            ];

            movementCalculatorMock.calculatePossibleMoves.and.returnValue(expectedPositions);

            // Act
            const result = service.calculatePossibleMovesForPlayer(worldMap, mockPlayerId);

            // Assert
            expect(result).toEqual(expectedPositions);
            expect(movementCalculatorMock.calculatePossibleMoves).toHaveBeenCalledWith({
                mapContext: {
                    terrain: worldMap.terrain,
                    objects: worldMap.objects,
                },
                startPosition: mockPlayerPosition,
                movementOptions: {
                    maxPoints: 5, // From player's speed attribute
                    avoidPlayers: [worldMap.participants[1]], // Other players
                },
            });
        });
    });

    describe('findShortestPath', () => {
        it('should return empty array if player is not found', () => {
            // Arrange
            const worldMap = createMockWorldMap();
            const nonExistentPlayerId = 'nonExistentPlayer';

            // Act
            const result = service.findShortestPath(worldMap, nonExistentPlayerId, mockDestination);

            // Assert
            expect(result).toEqual([]);
            expect(movementCalculatorMock.findPath).not.toHaveBeenCalled();
        });

        it('should return empty array if player has abandoned', () => {
            // Arrange
            const worldMap = createMockWorldMap(true);

            // Act
            const result = service.findShortestPath(worldMap, mockPlayerId, mockDestination);

            // Assert
            expect(result).toEqual([]);
            expect(movementCalculatorMock.findPath).not.toHaveBeenCalled();
        });

        it('should call movement calculator with correct parameters and return result', () => {
            // Arrange
            const worldMap = createMockWorldMap();

            movementCalculatorMock.findPath.and.returnValue({
                path: mockPath,
                cost: 2,
            });

            // Act
            const result = service.findShortestPath(worldMap, mockPlayerId, mockDestination);

            // Assert
            expect(result).toEqual(mockPath);
            expect(movementCalculatorMock.findPath).toHaveBeenCalledWith({
                mapContext: {
                    terrain: worldMap.terrain,
                    objects: worldMap.objects,
                },
                start: mockPlayerPosition,
                end: mockDestination,
                avoidPlayers: [worldMap.participants[1]], // Other players
            });
        });
    });

    describe('validateAndCalculateMovementPath', () => {
        it('should return invalid result if player is not found', () => {
            // Arrange
            const worldMap = createMockWorldMap();
            const nonExistentPlayerId = 'nonExistentPlayer';

            // Act
            const result = service.validateAndCalculateMovementPath(worldMap, nonExistentPlayerId, mockDestination);

            // Assert
            expect(result).toEqual({ valid: false });
            expect(movementCalculatorMock.calculatePossibleMoves).not.toHaveBeenCalled();
            expect(movementCalculatorMock.findPath).not.toHaveBeenCalled();
        });

        it('should return invalid result if player has abandoned', () => {
            // Arrange
            const worldMap = createMockWorldMap(true);

            // Act
            const result = service.validateAndCalculateMovementPath(worldMap, mockPlayerId, mockDestination);

            // Assert
            expect(result).toEqual({ valid: false });
            expect(movementCalculatorMock.calculatePossibleMoves).not.toHaveBeenCalled();
            expect(movementCalculatorMock.findPath).not.toHaveBeenCalled();
        });

        it('should return invalid result if destination is not in valid destinations', () => {
            // Arrange
            const worldMap = createMockWorldMap();
            const validDestinations: GridCoordinate[] = [
                { row: 1, col: 2 },
                { row: 2, col: 1 },
            ];
            const invalidDestination: GridCoordinate = { row: 3, col: 3 };

            movementCalculatorMock.calculatePossibleMoves.and.returnValue(validDestinations);

            // Act
            const result = service.validateAndCalculateMovementPath(worldMap, mockPlayerId, invalidDestination);

            // Assert
            expect(result).toEqual({ valid: false });
            expect(movementCalculatorMock.calculatePossibleMoves).toHaveBeenCalled();
            expect(movementCalculatorMock.findPath).not.toHaveBeenCalled();
        });

        it('should return invalid result if path is empty', () => {
            // Arrange
            const worldMap = createMockWorldMap();
            const validDestinations: GridCoordinate[] = [mockDestination];

            movementCalculatorMock.calculatePossibleMoves.and.returnValue(validDestinations);
            movementCalculatorMock.findPath.and.returnValue({
                path: [],
                cost: Infinity,
            });

            // Act
            const result = service.validateAndCalculateMovementPath(worldMap, mockPlayerId, mockDestination);

            // Assert
            expect(result).toEqual({ valid: false });
            expect(movementCalculatorMock.calculatePossibleMoves).toHaveBeenCalled();
            expect(movementCalculatorMock.findPath).toHaveBeenCalled();
        });

        it('should return invalid result if path cost exceeds movement points', () => {
            // Arrange
            const worldMap = createMockWorldMap();
            const validDestinations: GridCoordinate[] = [mockDestination];

            movementCalculatorMock.calculatePossibleMoves.and.returnValue(validDestinations);
            movementCalculatorMock.findPath.and.returnValue({
                path: mockPath,
                cost: 6, // More than player's speed (5)
            });

            // Act
            const result = service.validateAndCalculateMovementPath(worldMap, mockPlayerId, mockDestination);

            // Assert
            expect(result).toEqual({ valid: false });
            expect(movementCalculatorMock.calculatePossibleMoves).toHaveBeenCalled();
            expect(movementCalculatorMock.findPath).toHaveBeenCalled();
        });

        it('should return valid result with correct data if path is valid', () => {
            // Arrange
            const worldMap = createMockWorldMap();
            const validDestinations: GridCoordinate[] = [mockDestination];
            const pathCost = 2;
            const expectedResult: MovementPathValidationResult = {
                valid: true,
                path: mockPath,
                cost: pathCost,
                newMovementPoints: 3, // 5 (initial) - 2 (cost)
            };

            movementCalculatorMock.calculatePossibleMoves.and.returnValue(validDestinations);
            movementCalculatorMock.findPath.and.returnValue({
                path: mockPath,
                cost: pathCost,
            });

            // Act
            const result = service.validateAndCalculateMovementPath(worldMap, mockPlayerId, mockDestination);

            // Assert
            expect(result).toEqual(expectedResult);
            expect(movementCalculatorMock.calculatePossibleMoves).toHaveBeenCalled();
            expect(movementCalculatorMock.findPath).toHaveBeenCalled();
        });
    });
});
