/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldObject } from '@app/interfaces/game/game-state.interface';
import { TerrainTile } from '@app/interfaces/game/terrain.interface';
import { DestinationValidationParams, PathValidationParams } from '@app/interfaces/movement/path.interface';
import { PositionValidationParams, TeleportValidationParams } from '@app/interfaces/movement/pathfinding.interface';
import { SessionParticipant } from '@app/interfaces/player/player-state.interface';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { PathAnalyzerService } from './path-analyzer.service';

fdescribe('PathAnalyzerService', () => {
    let service: PathAnalyzerService;

    // Mock data for tests
    const mockTerrain: TerrainTile[][] = [
        [{ type: TileType.Grass }, { type: TileType.Water }, { type: TileType.Wall }],
        [{ type: TileType.Ice }, { type: TileType.Grass }, { type: TileType.Door, doorState: DoorState.Open }],
        [{ type: TileType.Door, doorState: DoorState.Closed }, { type: TileType.Water }, { type: TileType.Grass }],
    ];

    const mockPlayers: SessionParticipant[] = [
        {
            id: 'player1',
            name: 'Player 1',
            position: { row: 0, col: 0 },
            hasAbandoned: false,
        } as SessionParticipant,
        {
            id: 'player2',
            name: 'Player 2',
            position: { row: 2, col: 2 },
            hasAbandoned: false,
        } as SessionParticipant,
        {
            id: 'player3',
            name: 'Player 3',
            position: { row: 0, col: 2 },
            hasAbandoned: true,
        } as SessionParticipant,
    ];

    const mockObjects: WorldObject[] = [
        { id: 'obj1', position: { row: 0, col: 1 }, type: 'item' },
        { id: 'obj2', position: { row: 1, col: 2 }, type: 'item' },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [PathAnalyzerService],
        });
        service = TestBed.inject(PathAnalyzerService);
    });

    it('should be created', () => {
        // Assert
        expect(service).toBeTruthy();
    });

    describe('calculateMovementCost', () => {
        it('should return the cost for grass tile', () => {
            // Arrange
            const position: GridCoordinate = { row: 0, col: 0 };

            // Act
            const cost = service.calculateMovementCost(position, mockTerrain);

            // Assert
            expect(cost).toBe(1);
        });

        it('should return the cost for water tile', () => {
            // Arrange
            const position: GridCoordinate = { row: 0, col: 1 };

            // Act
            const cost = service.calculateMovementCost(position, mockTerrain);

            // Assert
            expect(cost).toBe(2);
        });

        it('should return the cost for ice tile', () => {
            // Arrange
            const position: GridCoordinate = { row: 1, col: 0 };

            // Act
            const cost = service.calculateMovementCost(position, mockTerrain);

            // Assert
            expect(cost).toBe(0);
        });

        it('should return the cost for door tile', () => {
            // Arrange
            const position: GridCoordinate = { row: 1, col: 2 };

            // Act
            const cost = service.calculateMovementCost(position, mockTerrain);

            // Assert
            expect(cost).toBe(1);
        });

        it('should return the cost for wall tile (-1)', () => {
            // Arrange
            const position: GridCoordinate = { row: 0, col: 2 };

            // Act
            const cost = service.calculateMovementCost(position, mockTerrain);

            // Assert
            expect(cost).toBe(-1);
        });
    });

    describe('getTileCost', () => {
        it('should return the cost for grass tile', () => {
            // Arrange
            const tile: TerrainTile = { type: TileType.Grass };

            // Act
            const cost = service.getTileCost(tile);

            // Assert
            expect(cost).toBe(1);
        });

        it('should return the cost for water tile', () => {
            // Arrange
            const tile: TerrainTile = { type: TileType.Water };

            // Act
            const cost = service.getTileCost(tile);

            // Assert
            expect(cost).toBe(2);
        });

        it('should return the cost for ice tile', () => {
            // Arrange
            const tile: TerrainTile = { type: TileType.Ice };

            // Act
            const cost = service.getTileCost(tile);

            // Assert
            expect(cost).toBe(0);
        });

        it('should return the cost for door tile', () => {
            // Arrange
            const tile: TerrainTile = { type: TileType.Door };

            // Act
            const cost = service.getTileCost(tile);

            // Assert
            expect(cost).toBe(1);
        });

        it('should return the cost for wall tile (-1)', () => {
            // Arrange
            const tile: TerrainTile = { type: TileType.Wall };

            // Act
            const cost = service.getTileCost(tile);

            // Assert
            expect(cost).toBe(-1);
        });
    });

    describe('isPositionOccupiedByPlayer', () => {
        it('should return true if position is occupied by active player', () => {
            // Arrange
            const position: GridCoordinate = { row: 0, col: 0 };

            // Act
            const isOccupied = service.isPositionOccupiedByPlayer(position, mockPlayers);

            // Assert
            expect(isOccupied).toBe(true);
        });

        it('should return false if position is occupied by abandoned player', () => {
            // Arrange
            const position: GridCoordinate = { row: 0, col: 2 };

            // Act
            const isOccupied = service.isPositionOccupiedByPlayer(position, mockPlayers);

            // Assert
            expect(isOccupied).toBe(false);
        });

        it('should return false if position is not occupied by any player', () => {
            // Arrange
            const position: GridCoordinate = { row: 1, col: 1 };

            // Act
            const isOccupied = service.isPositionOccupiedByPlayer(position, mockPlayers);

            // Assert
            expect(isOccupied).toBe(false);
        });
    });

    describe('isOutOfBounds', () => {
        it('should return true if row is negative', () => {
            // Arrange
            const position: GridCoordinate = { row: -1, col: 0 };

            // Act
            const isOutOfBounds = service.isOutOfBounds(position, mockTerrain);

            // Assert
            expect(isOutOfBounds).toBe(true);
        });

        it('should return true if column is negative', () => {
            // Arrange
            const position: GridCoordinate = { row: 0, col: -1 };

            // Act
            const isOutOfBounds = service.isOutOfBounds(position, mockTerrain);

            // Assert
            expect(isOutOfBounds).toBe(true);
        });

        it('should return true if row is greater than or equal to terrain length', () => {
            // Arrange
            const position: GridCoordinate = { row: mockTerrain.length, col: 0 };

            // Act
            const isOutOfBounds = service.isOutOfBounds(position, mockTerrain);

            // Assert
            expect(isOutOfBounds).toBe(true);
        });

        it('should return true if column is greater than or equal to terrain row length', () => {
            // Arrange
            const position: GridCoordinate = { row: 0, col: mockTerrain[0].length };

            // Act
            const isOutOfBounds = service.isOutOfBounds(position, mockTerrain);

            // Assert
            expect(isOutOfBounds).toBe(true);
        });

        it('should return false if position is within bounds', () => {
            // Arrange
            const position: GridCoordinate = { row: 1, col: 1 };

            // Act
            const isOutOfBounds = service.isOutOfBounds(position, mockTerrain);

            // Assert
            expect(isOutOfBounds).toBe(false);
        });
    });

    describe('getPositionKey', () => {
        it('should return string key from position', () => {
            // Arrange
            const position: GridCoordinate = { row: 1, col: 2 };

            // Act
            const key = service.getPositionKey(position);

            // Assert
            expect(key).toBe('1,2');
        });
    });

    describe('createObjectMap', () => {
        it('should create map with position keys for objects', () => {
            // Act
            const objectMap = service.createObjectMap(mockObjects);

            // Assert
            expect(objectMap.size).toBe(2);
            expect(objectMap.get('0,1')).toBe(mockObjects[0]);
            expect(objectMap.get('1,2')).toBe(mockObjects[1]);
        });

        it('should return empty map when no objects are provided', () => {
            // Act
            const objectMap = service.createObjectMap([]);

            // Assert
            expect(objectMap.size).toBe(0);
        });
    });

    describe('isSamePosition', () => {
        it('should return true when positions are the same', () => {
            // Arrange
            const positionA: GridCoordinate = { row: 1, col: 2 };
            const positionB: GridCoordinate = { row: 1, col: 2 };

            // Act
            const result = service.isSamePosition(positionA, positionB);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false when positions have different rows', () => {
            // Arrange
            const positionA: GridCoordinate = { row: 1, col: 2 };
            const positionB: GridCoordinate = { row: 2, col: 2 };

            // Act
            const result = service.isSamePosition(positionA, positionB);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false when positions have different columns', () => {
            // Arrange
            const positionA: GridCoordinate = { row: 1, col: 2 };
            const positionB: GridCoordinate = { row: 1, col: 3 };

            // Act
            const result = service.isSamePosition(positionA, positionB);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('isValidPositionForPath', () => {
        it('should return false if position is out of bounds', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: -1, col: 0 },
                terrainContext: {
                    terrain: mockTerrain,
                    objects: [],
                },
            };

            // Act
            const isValid = service.isValidPositionForPath(params);

            // Assert
            expect(isValid).toBe(false);
        });

        it('should return false if position is not traversable (wall)', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 0, col: 2 },
                terrainContext: {
                    terrain: mockTerrain,
                    objects: [],
                },
            };

            // Act
            const isValid = service.isValidPositionForPath(params);

            // Assert
            expect(isValid).toBe(false);
        });

        it('should return false if position is occupied by another player', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 0, col: 0 },
                terrainContext: {
                    terrain: mockTerrain,
                    objects: [],
                },
                otherPlayers: mockPlayers,
            };

            // Act
            const isValid = service.isValidPositionForPath(params);

            // Assert
            expect(isValid).toBe(false);
        });

        it('should return false if position is a closed door', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 2, col: 0 },
                terrainContext: {
                    terrain: mockTerrain,
                    objects: [],
                },
            };

            // Act
            const isValid = service.isValidPositionForPath(params);

            // Assert
            expect(isValid).toBe(false);
        });

        it('should return true if position is valid (open door)', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 1, col: 2 },
                terrainContext: {
                    terrain: mockTerrain,
                    objects: [],
                },
            };

            // Act
            const isValid = service.isValidPositionForPath(params);

            // Assert
            expect(isValid).toBe(true);
        });

        it('should return true if position is valid (normal terrain)', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 1, col: 1 },
                terrainContext: {
                    terrain: mockTerrain,
                    objects: [],
                },
            };

            // Act
            const isValid = service.isValidPositionForPath(params);

            // Assert
            expect(isValid).toBe(true);
        });
    });

    describe('isValidTeleportDestination', () => {
        it('should return false if position is invalid for path', () => {
            // Arrange
            const params: TeleportValidationParams = {
                destination: { row: -1, col: 0 },
                terrainContext: {
                    terrain: mockTerrain,
                    objects: [],
                },
            };

            // Act
            const isValid = service.isValidTeleportDestination(params);

            // Assert
            expect(isValid).toBe(false);
        });

        it('should return true if position is valid for teleportation', () => {
            // Arrange
            const params: TeleportValidationParams = {
                destination: { row: 1, col: 1 },
                terrainContext: {
                    terrain: mockTerrain,
                    objects: [],
                },
            };

            // Act
            const isValid = service.isValidTeleportDestination(params);

            // Assert
            expect(isValid).toBe(true);
        });
    });

    describe('isValidDestination', () => {
        it('should return true if destination is in valid destinations list', () => {
            // Arrange
            const params: DestinationValidationParams = {
                destination: { row: 1, col: 1 },
                validDestinations: [
                    { row: 0, col: 0 },
                    { row: 1, col: 1 },
                    { row: 2, col: 2 },
                ],
            };

            // Act
            const isValid = service.isValidDestination(params);

            // Assert
            expect(isValid).toBe(true);
        });

        it('should return false if destination is not in valid destinations list', () => {
            // Arrange
            const params: DestinationValidationParams = {
                destination: { row: 3, col: 3 },
                validDestinations: [
                    { row: 0, col: 0 },
                    { row: 1, col: 1 },
                    { row: 2, col: 2 },
                ],
            };

            // Act
            const isValid = service.isValidDestination(params);

            // Assert
            expect(isValid).toBe(false);
        });
    });

    describe('isPathValid', () => {
        it('should return false if path is empty', () => {
            // Arrange
            const params: PathValidationParams = {
                path: [],
                availablePoints: 5,
                pathCost: 3,
            };

            // Act
            const isValid = service.isPathValid(params);

            // Assert
            expect(isValid).toBe(false);
        });

        it('should return false if path cost exceeds available points', () => {
            // Arrange
            const params: PathValidationParams = {
                path: [
                    { row: 0, col: 0 },
                    { row: 0, col: 1 },
                ],
                availablePoints: 1,
                pathCost: 2,
            };

            // Act
            const isValid = service.isPathValid(params);

            // Assert
            expect(isValid).toBe(false);
        });

        it('should return true if path is valid and cost is within available points', () => {
            // Arrange
            const params: PathValidationParams = {
                path: [
                    { row: 0, col: 0 },
                    { row: 0, col: 1 },
                ],
                availablePoints: 5,
                pathCost: 3,
            };

            // Act
            const isValid = service.isPathValid(params);

            // Assert
            expect(isValid).toBe(true);
        });

        it('should return true if path cost equals available points', () => {
            // Arrange
            const params: PathValidationParams = {
                path: [
                    { row: 0, col: 0 },
                    { row: 0, col: 1 },
                ],
                availablePoints: 3,
                pathCost: 3,
            };

            // Act
            const isValid = service.isPathValid(params);

            // Assert
            expect(isValid).toBe(true);
        });
    });

    // Testing private methods using type casting
    describe('isTraversableTile (private)', () => {
        it('should return true for traversable tiles', () => {
            // Arrange
            const position: GridCoordinate = { row: 0, col: 0 }; // Grass tile

            // Act
            const isTraversable = (service as any).isTraversableTile(position, mockTerrain);

            // Assert
            expect(isTraversable).toBe(true);
        });

        it('should return false for non-traversable tiles', () => {
            // Arrange
            const position: GridCoordinate = { row: 0, col: 2 }; // Wall tile

            // Act
            const isTraversable = (service as any).isTraversableTile(position, mockTerrain);

            // Assert
            expect(isTraversable).toBe(false);
        });
    });

    describe('isDoorAccessible (private)', () => {
        it('should return true for open door', () => {
            // Arrange
            const position: GridCoordinate = { row: 1, col: 2 }; // Open door

            // Act
            const isAccessible = (service as any).isDoorAccessible(position, mockTerrain);

            // Assert
            expect(isAccessible).toBe(true);
        });

        it('should return false for closed door', () => {
            // Arrange
            const position: GridCoordinate = { row: 2, col: 0 }; // Closed door

            // Act
            const isAccessible = (service as any).isDoorAccessible(position, mockTerrain);

            // Assert
            expect(isAccessible).toBe(false);
        });

        it('should return true for non-door tiles', () => {
            // Arrange
            const position: GridCoordinate = { row: 0, col: 0 }; // Grass tile

            // Act
            const isAccessible = (service as any).isDoorAccessible(position, mockTerrain);

            // Assert
            expect(isAccessible).toBe(true);
        });
    });
});
