/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    DestinationValidationParams,
    PathValidationParams,
    PositionValidationParams,
    TeleportValidationParams,
    TerrainContext,
} from '@app/modules/live-session/interfaces/validation-result.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { PathAnalyzerService } from './path-analyzer.service';

describe('PathAnalyzerService', () => {
    let service: PathAnalyzerService;

    // Mock data
    const mockPosition: GridCoordinate = { row: 1, col: 1 };

    const mockPlayer1: SessionParticipant = {
        id: 'player1',
        position: { row: 2, col: 2 },
        hasAbandoned: false,
    } as SessionParticipant;

    const mockPlayer2: SessionParticipant = {
        id: 'player2',
        position: { row: 3, col: 3 },
        hasAbandoned: true, // This player has abandoned
    } as SessionParticipant;

    const mockPlayers: SessionParticipant[] = [mockPlayer1, mockPlayer2];

    const mockTerrain: TerrainTile[][] = [
        [
            { type: TileType.Grass, position: { row: 0, col: 0 } },
            { type: TileType.Grass, position: { row: 0, col: 1 } },
            { type: TileType.Wall, position: { row: 0, col: 2 } },
        ],
        [
            { type: TileType.Grass, position: { row: 1, col: 0 } },
            { type: TileType.Grass, position: { row: 1, col: 1 } },
            { type: TileType.Door, position: { row: 1, col: 2 }, doorState: DoorState.Open },
        ],
        [
            { type: TileType.Water, position: { row: 2, col: 0 } },
            { type: TileType.Ice, position: { row: 2, col: 1 } },
            { type: TileType.Door, position: { row: 2, col: 2 }, doorState: DoorState.Closed },
        ],
    ];

    const mockObjects: WorldObject[] = [
        { position: { row: 0, col: 0 }, type: ItemType.Potion } as WorldObject,
        { position: { row: 2, col: 1 }, type: ItemType.Boat } as WorldObject,
    ];

    const mockTerrainContext: TerrainContext = {
        terrain: mockTerrain,
        objects: mockObjects,
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [PathAnalyzerService],
        }).compile();

        service = module.get<PathAnalyzerService>(PathAnalyzerService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('calculateMovementCost', () => {
        it('should calculate correct movement cost for different tile types', () => {
            // Arrange - positions for different tile types
            const grassPosition: GridCoordinate = { row: 1, col: 1 }; // Grass
            const icePosition: GridCoordinate = { row: 2, col: 1 }; // Ice
            const waterPosition: GridCoordinate = { row: 2, col: 0 }; // Water
            const doorPosition: GridCoordinate = { row: 1, col: 2 }; // Door
            const wallPosition: GridCoordinate = { row: 0, col: 2 }; // Wall

            // Act
            const grassCost = service.calculateMovementCost(grassPosition, mockTerrain);
            const iceCost = service.calculateMovementCost(icePosition, mockTerrain);
            const waterCost = service.calculateMovementCost(waterPosition, mockTerrain);
            const doorCost = service.calculateMovementCost(doorPosition, mockTerrain);
            const wallCost = service.calculateMovementCost(wallPosition, mockTerrain);

            // Assert
            expect(grassCost).toBe(1); // Grass costs 1
            expect(iceCost).toBe(0); // Ice costs 0
            expect(waterCost).toBe(2); // Water costs 2
            expect(doorCost).toBe(1); // Door costs 1
            expect(wallCost).toBe(-1); // Wall costs -1 (not traversable)
        });
    });

    describe('getTileCost', () => {
        it('should return -1 for wall tiles without flying boots', () => {
            // Arrange
            const wallTile = { type: TileType.Wall, position: { row: 1, col: 1 } };
            const player = {
                id: 'player1',
                position: { row: 1, col: 1 },
                hasAbandoned: false,
                inventory: [],
            } as SessionParticipant;

            // Act
            const result = service.getTileCost(wallTile, player);

            // Assert
            expect(result).toBe(-1);
        });

        it('should return 1 for wall tiles with flying boots', () => {
            // Arrange
            const wallTile = { type: TileType.Wall, position: { row: 1, col: 1 } };
            const player = {
                id: 'player1',
                position: { row: 1, col: 1 },
                hasAbandoned: false,
                inventory: [ItemType.FlyingBoots],
            } as SessionParticipant;

            // Act
            const result = service.getTileCost(wallTile, player);

            // Assert
            expect(result).toBe(1);
        });

        it('should return correct costs for non-wall tiles regardless of flying boots', () => {
            // Arrange
            const grassTile = { type: TileType.Grass, position: { row: 1, col: 1 } };
            const iceTile = { type: TileType.Ice, position: { row: 2, col: 2 } };
            const waterTile = { type: TileType.Water, position: { row: 3, col: 3 } };

            const playerWithFlyingBoots = {
                id: 'player1',
                position: { row: 1, col: 1 },
                hasAbandoned: false,
                inventory: [ItemType.FlyingBoots],
            } as SessionParticipant;
            const playerWithoutFlyingBoots = {
                id: 'player2',
                position: { row: 1, col: 1 },
                hasAbandoned: false,
                inventory: [],
            } as SessionParticipant;

            // Act & Assert
            expect(service.getTileCost(grassTile, playerWithFlyingBoots)).toBe(1);
            expect(service.getTileCost(grassTile, playerWithoutFlyingBoots)).toBe(1);

            expect(service.getTileCost(iceTile, playerWithFlyingBoots)).toBe(0);
            expect(service.getTileCost(iceTile, playerWithoutFlyingBoots)).toBe(0);

            expect(service.getTileCost(waterTile, playerWithFlyingBoots)).toBe(2);
            expect(service.getTileCost(waterTile, playerWithoutFlyingBoots)).toBe(2);
        });
    });

    describe('isPositionOccupiedByPlayer', () => {
        it('should return true if position is occupied by a non-abandoned player', () => {
            // Act
            const result = service.isPositionOccupiedByPlayer(mockPlayer1.position, mockPlayers);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false if position is not occupied by any player', () => {
            // Arrange
            const emptyPosition: GridCoordinate = { row: 4, col: 4 };

            // Act
            const result = service.isPositionOccupiedByPlayer(emptyPosition, mockPlayers);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if position is occupied by an abandoned player', () => {
            // Act
            const result = service.isPositionOccupiedByPlayer(mockPlayer2.position, mockPlayers);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('isOutOfBounds', () => {
        it('should return true if row is negative', () => {
            // Arrange
            const outOfBoundsPosition: GridCoordinate = { row: -1, col: 1 };

            // Act
            const result = service.isOutOfBounds(outOfBoundsPosition, mockTerrain);

            // Assert
            expect(result).toBe(true);
        });

        it('should return true if row is beyond terrain dimensions', () => {
            // Arrange
            const outOfBoundsPosition: GridCoordinate = { row: 3, col: 1 }; // mockTerrain has 3 rows (0-2)

            // Act
            const result = service.isOutOfBounds(outOfBoundsPosition, mockTerrain);

            // Assert
            expect(result).toBe(true);
        });

        it('should return true if column is negative', () => {
            // Arrange
            const outOfBoundsPosition: GridCoordinate = { row: 1, col: -1 };

            // Act
            const result = service.isOutOfBounds(outOfBoundsPosition, mockTerrain);

            // Assert
            expect(result).toBe(true);
        });

        it('should return true if column is beyond terrain dimensions', () => {
            // Arrange
            const outOfBoundsPosition: GridCoordinate = { row: 1, col: 3 }; // mockTerrain has 3 columns (0-2)

            // Act
            const result = service.isOutOfBounds(outOfBoundsPosition, mockTerrain);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false if position is within terrain dimensions', () => {
            // Act
            const result = service.isOutOfBounds(mockPosition, mockTerrain);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getPositionKey', () => {
        it('should create a consistent string key from a position', () => {
            // Act
            const key = service.getPositionKey(mockPosition);

            // Assert
            expect(key).toBe('1,1');
        });

        it('should create different keys for different positions', () => {
            // Arrange
            const position1: GridCoordinate = { row: 1, col: 2 };
            const position2: GridCoordinate = { row: 2, col: 1 };

            // Act
            const key1 = service.getPositionKey(position1);
            const key2 = service.getPositionKey(position2);

            // Assert
            expect(key1).not.toBe(key2);
            expect(key1).toBe('1,2');
            expect(key2).toBe('2,1');
        });
    });

    describe('createObjectMap', () => {
        it('should create a map of objects indexed by position key', () => {
            // Act
            const objectMap = service.createObjectMap(mockObjects);

            // Assert
            expect(objectMap.size).toBe(2);
            expect(objectMap.has('0,0')).toBe(true);
            expect(objectMap.has('2,1')).toBe(true);
            expect(objectMap.get('0,0')).toBe(mockObjects[0]);
            expect(objectMap.get('2,1')).toBe(mockObjects[1]);
        });

        it('should handle empty object array', () => {
            // Act
            const objectMap = service.createObjectMap([]);

            // Assert
            expect(objectMap.size).toBe(0);
        });
    });

    describe('isSamePosition', () => {
        it('should return true for identical positions', () => {
            // Arrange
            const positionA: GridCoordinate = { row: 1, col: 1 };
            const positionB: GridCoordinate = { row: 1, col: 1 };

            // Act
            const result = service.isSamePosition(positionA, positionB);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false for different positions', () => {
            // Arrange
            const positionA: GridCoordinate = { row: 1, col: 1 };
            const positionB: GridCoordinate = { row: 1, col: 2 };

            // Act
            const result = service.isSamePosition(positionA, positionB);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('isValidPositionForPath', () => {
        it('should return false for out of bounds positions', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: -1, col: 1 },
                terrainContext: mockTerrainContext,
            };

            // Act
            const result = service.isValidPositionForPath(params);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false for non-traversable tiles (wall)', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 0, col: 2 }, // Wall tile
                terrainContext: mockTerrainContext,
            };

            // Act
            const result = service.isValidPositionForPath(params);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false for positions occupied by other players', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 2, col: 2 }, // Position of player1
                terrainContext: mockTerrainContext,
                otherPlayers: mockPlayers,
            };

            // Act
            const result = service.isValidPositionForPath(params);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false for positions with closed doors', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 2, col: 2 }, // Closed door
                terrainContext: mockTerrainContext,
            };

            // Act
            const result = service.isValidPositionForPath(params);

            // Assert
            expect(result).toBe(false);
        });

        it('should return true for valid positions', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 1, col: 1 }, // Grass tile
                terrainContext: mockTerrainContext,
            };

            // Act
            const result = service.isValidPositionForPath(params);

            // Assert
            expect(result).toBe(true);
        });

        it('should return true for open door positions', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 1, col: 2 }, // Open door
                terrainContext: mockTerrainContext,
            };

            // Act
            const result = service.isValidPositionForPath(params);

            // Assert
            expect(result).toBe(true);
        });

        it('should handle missing otherPlayers parameter', () => {
            // Arrange
            const params: PositionValidationParams = {
                position: { row: 1, col: 1 }, // Grass tile
                terrainContext: mockTerrainContext,
                // otherPlayers parameter intentionally omitted
            };

            // Act
            const result = service.isValidPositionForPath(params);

            // Assert
            expect(result).toBe(true);
        });

        it('should correctly handle positions that fail multiple validation checks', () => {
            // Arrange - A position that is both out of bounds and would be occupied by a player
            const outOfBoundsPos: GridCoordinate = { row: 10, col: 10 };

            // Create a player at the out of bounds position (though this wouldn't normally happen)
            const mockPlayerAtBadPos: SessionParticipant = {
                id: 'badPlayer',
                position: outOfBoundsPos,
                hasAbandoned: false,
            } as SessionParticipant;

            const params: PositionValidationParams = {
                position: outOfBoundsPos,
                terrainContext: mockTerrainContext,
                otherPlayers: [mockPlayerAtBadPos],
            };

            // Create spies to ensure the correct method causes the validation to fail
            const isOutOfBoundsSpy = jest.spyOn(service, 'isOutOfBounds').mockReturnValue(true);
            const isPositionOccupiedSpy = jest.spyOn(service, 'isPositionOccupiedByPlayer');

            // Act
            const result = service.isValidPositionForPath(params);

            // Assert
            expect(result).toBe(false);
            expect(isOutOfBoundsSpy).toHaveBeenCalled();
            expect(isPositionOccupiedSpy).not.toHaveBeenCalled(); // Should not be called as we fail early

            // Clean up
            isOutOfBoundsSpy.mockRestore();
            isPositionOccupiedSpy.mockRestore();
        });
    });

    describe('isValidTeleportDestination', () => {
        it('should validate teleport destinations using position validation', () => {
            // Arrange
            const params: TeleportValidationParams = {
                destination: { row: 1, col: 1 }, // Valid position
                terrainContext: mockTerrainContext,
            };

            // Act
            const result = service.isValidTeleportDestination(params);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false for invalid teleport destinations', () => {
            // Arrange
            const params: TeleportValidationParams = {
                destination: { row: 0, col: 2 }, // Wall tile (invalid)
                terrainContext: mockTerrainContext,
            };

            // Act
            const result = service.isValidTeleportDestination(params);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if destination has an object on it', () => {
            // Arrange
            const params: TeleportValidationParams = {
                destination: { row: 0, col: 0 }, // Position with a potion object
                terrainContext: mockTerrainContext,
            };

            // Act
            const result = service.isValidTeleportDestination(params);

            // Assert
            expect(result).toBe(false);
        });

        it('should handle otherPlayers parameter correctly', () => {
            // Arrange
            const params: TeleportValidationParams = {
                destination: { row: 1, col: 1 }, // Valid position
                terrainContext: mockTerrainContext,
                otherPlayers: mockPlayers,
            };

            // Create a spy on isValidPositionForPath to ensure it's called with correct parameters
            const isValidPositionForPathSpy = jest.spyOn(service, 'isValidPositionForPath');

            // Act
            service.isValidTeleportDestination(params);

            // Assert
            expect(isValidPositionForPathSpy).toHaveBeenCalledWith({
                position: params.destination,
                terrainContext: params.terrainContext,
                otherPlayers: params.otherPlayers,
            });

            // Clean up
            isValidPositionForPathSpy.mockRestore();
        });

        it('should return true for a valid teleport destination with no objects', () => {
            // Arrange
            // Create a context with no objects at test position
            const noObjectsContext = {
                terrain: mockTerrain,
                objects: [{ position: { row: 5, col: 5 }, type: ItemType.Potion } as WorldObject],
            };

            const params: TeleportValidationParams = {
                destination: { row: 1, col: 1 }, // Valid position with no objects
                terrainContext: noObjectsContext,
            };

            // Act
            const result = service.isValidTeleportDestination(params);

            // Assert
            expect(result).toBe(true);
        });
    });

    describe('isValidDestination', () => {
        it('should return true if destination is in the valid destinations list', () => {
            // Arrange
            const validDestinations: GridCoordinate[] = [
                { row: 1, col: 1 },
                { row: 2, col: 2 },
                { row: 3, col: 3 },
            ];

            const params: DestinationValidationParams = {
                destination: { row: 2, col: 2 },
                validDestinations,
            };

            // Act
            const result = service.isValidDestination(params);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false if destination is not in the valid destinations list', () => {
            // Arrange
            const validDestinations: GridCoordinate[] = [
                { row: 1, col: 1 },
                { row: 3, col: 3 },
            ];

            const params: DestinationValidationParams = {
                destination: { row: 2, col: 2 },
                validDestinations,
            };

            // Act
            const result = service.isValidDestination(params);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('isPathValid', () => {
        it('should return false for empty paths', () => {
            // Arrange
            const params: PathValidationParams = {
                path: [],
                availablePoints: 5,
                pathCost: 0,
            };

            // Act
            const result = service.isPathValid(params);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if path cost exceeds available points', () => {
            // Arrange
            const params: PathValidationParams = {
                path: [
                    { row: 1, col: 1 },
                    { row: 2, col: 2 },
                ],
                availablePoints: 1,
                pathCost: 2,
            };

            // Act
            const result = service.isPathValid(params);

            // Assert
            expect(result).toBe(false);
        });

        it('should return true for valid paths within available points', () => {
            // Arrange
            const params: PathValidationParams = {
                path: [
                    { row: 1, col: 1 },
                    { row: 2, col: 2 },
                ],
                availablePoints: 5,
                pathCost: 2,
            };

            // Act
            const result = service.isPathValid(params);

            // Assert
            expect(result).toBe(true);
        });

        it('should return true for valid paths with exact cost matching available points', () => {
            // Arrange
            const params: PathValidationParams = {
                path: [
                    { row: 1, col: 1 },
                    { row: 2, col: 2 },
                ],
                availablePoints: 2,
                pathCost: 2,
            };

            // Act
            const result = service.isPathValid(params);

            // Assert
            expect(result).toBe(true);
        });
    });

    describe('Private methods', () => {
        describe('isTraversableTile', () => {
            it('should return false for wall tiles without flying boots', () => {
                // Arrange
                const terrain: TerrainTile[][] = [
                    [
                        { type: TileType.Grass, position: { row: 0, col: 0 } },
                        { type: TileType.Grass, position: { row: 0, col: 1 } },
                    ],
                    [
                        { type: TileType.Wall, position: { row: 1, col: 0 } },
                        { type: TileType.Grass, position: { row: 1, col: 1 } },
                    ],
                ];
                const wallPosition: GridCoordinate = { row: 1, col: 0 };
                const player = {
                    id: 'player1',
                    position: { row: 1, col: 1 },
                    hasAbandoned: false,
                    inventory: [],
                } as SessionParticipant;

                // Act
                // @ts-ignore: Access private method for testing
                const result = service['isTraversableTile'](wallPosition, terrain, player);

                // Assert
                expect(result).toBe(false);
            });

            it('should return true for wall tiles with flying boots', () => {
                // Arrange
                const terrain: TerrainTile[][] = [
                    [
                        { type: TileType.Grass, position: { row: 0, col: 0 } },
                        { type: TileType.Grass, position: { row: 0, col: 1 } },
                    ],
                    [
                        { type: TileType.Wall, position: { row: 1, col: 0 } },
                        { type: TileType.Grass, position: { row: 1, col: 1 } },
                    ],
                ];
                const wallPosition: GridCoordinate = { row: 1, col: 0 };
                const player = {
                    id: 'player1',
                    position: { row: 1, col: 1 },
                    hasAbandoned: false,
                    inventory: [ItemType.FlyingBoots],
                } as SessionParticipant;

                // Act
                // @ts-ignore: Access private method for testing
                const result = service['isTraversableTile'](wallPosition, terrain, player);

                // Assert
                expect(result).toBe(true);
            });
        });

        describe('isDoorAccessible', () => {
            it('should return true for open doors', () => {
                // Arrange
                const position: GridCoordinate = { row: 1, col: 2 }; // Open door

                // Act
                const result = (service as any).isDoorAccessible(position, mockTerrain);

                // Assert
                expect(result).toBe(true);
            });

            it('should return false for closed doors', () => {
                // Arrange
                const position: GridCoordinate = { row: 2, col: 2 }; // Closed door

                // Act
                const result = (service as any).isDoorAccessible(position, mockTerrain);

                // Assert
                expect(result).toBe(false);
            });

            it('should return true for non-door tiles', () => {
                // Arrange
                const position: GridCoordinate = { row: 1, col: 1 }; // Grass tile

                // Act
                const result = (service as any).isDoorAccessible(position, mockTerrain);

                // Assert
                expect(result).toBe(true);
            });
        });
    });

    describe('admin/test', () => {
        it('should perform a smoke test of the service', () => {
            // Test tile cost calculations
            const grassTile: TerrainTile = { type: TileType.Grass, position: { row: 0, col: 0 } };
            const grassCost = service.getTileCost(grassTile);
            expect(grassCost).toBe(1);

            // Test position occupied check
            const isOccupied = service.isPositionOccupiedByPlayer(mockPlayer1.position, mockPlayers);
            expect(isOccupied).toBe(true);

            // Test bounds checking
            const outOfBounds = service.isOutOfBounds({ row: -1, col: 0 }, mockTerrain);
            expect(outOfBounds).toBe(true);

            // Test position key generation
            const posKey = service.getPositionKey({ row: 1, col: 2 });
            expect(posKey).toBe('1,2');

            // Test object map creation
            const objectMap = service.createObjectMap(mockObjects);
            expect(objectMap.size).toBe(2);

            // Test path validation
            const pathValid = service.isPathValid({
                path: [
                    { row: 1, col: 1 },
                    { row: 2, col: 2 },
                ],
                availablePoints: 5,
                pathCost: 2,
            });
            expect(pathValid).toBe(true);
        });
        // eslint-disable-next-line max-lines
    });
});
