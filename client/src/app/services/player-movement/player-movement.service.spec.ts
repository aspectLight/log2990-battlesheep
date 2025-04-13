import { TestBed } from '@angular/core/testing';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldMapData } from '@app/interfaces/game/game-state.interface';
import { MovementCalculatorService } from '@app/services/movement-calculator/movement-calculator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { TileType } from '@common/enums/tile.enum';
import { PlayerMovementService } from './player-movement.service';

fdescribe('PlayerMovementService', () => {
    let service: PlayerMovementService;
    let movementCalculatorMock: jasmine.SpyObj<MovementCalculatorService>;

    const mockPlayerId = 'player1';
    const mockPlayerPosition: GridCoordinate = { row: 1, col: 1 };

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
        movementCalculatorMock = jasmine.createSpyObj('MovementCalculatorService', ['calculatePossibleMoves']);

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
});
