/* eslint-disable max-lines */
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { GridPositionService } from './grid-position.service';

describe('GridPositionService', () => {
    let service: GridPositionService;

    // Mock data
    const createMockPlayers = (): SessionParticipant[] => [
        {
            id: 'player1',
            name: 'Player 1',
            avatar: Avatar.BlueWarrior,
            attributeModifier: Attribute.Attack,
            position: { row: 1, col: 1 },
            spawnPoint: { row: 0, col: 0 },
            attributes: { [Attribute.Health]: 10, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
            maxAttributes: { [Attribute.Health]: 10, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
            hasAbandoned: false,
            combatsWon: 0,
            actionsPerRound: 1,
            inventory: [],
        },
        {
            id: 'player2',
            name: 'Player 2',
            avatar: Avatar.BlueArcher,
            attributeModifier: Attribute.Speed,
            position: { row: 3, col: 3 },
            spawnPoint: { row: 3, col: 3 },
            attributes: { [Attribute.Health]: 10, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
            maxAttributes: { [Attribute.Health]: 10, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
            hasAbandoned: false,
            combatsWon: 0,
            actionsPerRound: 1,
            inventory: [],
        },
    ];

    const createMockTerrain = (): TerrainTile[][] => [
        [
            { position: { row: 0, col: 0 }, type: TileType.Grass },
            { position: { row: 0, col: 1 }, type: TileType.Grass },
            { position: { row: 0, col: 2 }, type: TileType.Wall },
        ],
        [
            { position: { row: 1, col: 0 }, type: TileType.Water },
            { position: { row: 1, col: 1 }, type: TileType.Ice },
            { position: { row: 1, col: 2 }, type: TileType.Door, doorState: DoorState.Closed },
        ],
        [
            { position: { row: 2, col: 0 }, type: TileType.Door, doorState: DoorState.Open },
            { position: { row: 2, col: 1 }, type: TileType.Grass },
            { position: { row: 2, col: 2 }, type: TileType.Grass },
        ],
    ];

    const createMockObjects = (): WorldObject[] => [
        { position: { row: 0, col: 0 }, type: ItemType.SpawnPoint },
        { position: { row: 3, col: 3 }, type: ItemType.SpawnPoint },
        { position: { row: 2, col: 2 }, type: ItemType.Potion },
    ];

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [GridPositionService],
        }).compile();

        service = module.get<GridPositionService>(GridPositionService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('isPositionOccupied', () => {
        it('should return true if position is occupied by a player', () => {
            // Arrange
            const mockPlayers = createMockPlayers();
            const position: GridCoordinate = { row: 1, col: 1 };

            // Act
            const result = service.isPositionOccupied(position, mockPlayers);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false if position is not occupied by a player', () => {
            // Arrange
            const mockPlayers = createMockPlayers();
            const position: GridCoordinate = { row: 2, col: 2 };

            // Act
            const result = service.isPositionOccupied(position, mockPlayers);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false for an empty players array', () => {
            // Arrange
            const emptyPlayers: SessionParticipant[] = [];
            const position: GridCoordinate = { row: 1, col: 1 };

            // Act
            const result = service.isPositionOccupied(position, emptyPlayers);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('isPositionBlocked', () => {
        it('should return true for a wall tile', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const position: GridCoordinate = { row: 0, col: 2 };

            // Act
            const result = service.isPositionBlocked(position, mockTerrain);

            // Assert
            expect(result).toBe(true);
        });

        it('should return true for a closed door', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const position: GridCoordinate = { row: 1, col: 2 };

            // Act
            const result = service.isPositionBlocked(position, mockTerrain);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false for an open door', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const position: GridCoordinate = { row: 2, col: 0 };

            // Act
            const result = service.isPositionBlocked(position, mockTerrain);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false for passable tile types (grass, water, ice)', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const grassPosition: GridCoordinate = { row: 0, col: 0 };
            const waterPosition: GridCoordinate = { row: 1, col: 0 };
            const icePosition: GridCoordinate = { row: 1, col: 1 };

            // Act
            const grassResult = service.isPositionBlocked(grassPosition, mockTerrain);
            const waterResult = service.isPositionBlocked(waterPosition, mockTerrain);
            const iceResult = service.isPositionBlocked(icePosition, mockTerrain);

            // Assert
            expect(grassResult).toBe(false);
            expect(waterResult).toBe(false);
            expect(iceResult).toBe(false);
        });

        it('should return true if the position is out of bounds', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const outOfBoundsPosition: GridCoordinate = { row: 5, col: 5 };

            // Act
            const result = service.isPositionBlocked(outOfBoundsPosition, mockTerrain);

            // Assert
            expect(result).toBe(true);
        });
    });

    describe('isOutOfBounds', () => {
        it('should return true for positions outside terrain boundaries', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const positions: GridCoordinate[] = [
                { row: -1, col: 0 },
                { row: 0, col: -1 },
                { row: mockTerrain.length, col: 0 },
                { row: 0, col: mockTerrain[0].length },
            ];

            // Act & Assert
            positions.forEach((position) => {
                expect(service.isOutOfBounds(position, mockTerrain)).toBe(true);
            });
        });

        it('should return false for positions within terrain boundaries', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const validPosition: GridCoordinate = { row: 1, col: 1 };

            // Act
            const result = service.isOutOfBounds(validPosition, mockTerrain);

            // Assert
            expect(result).toBe(false);
        });

        it('should handle edge cases correctly', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const edgePositions: GridCoordinate[] = [
                { row: 0, col: 0 },
                { row: mockTerrain.length - 1, col: 0 },
                { row: 0, col: mockTerrain[0].length - 1 },
                { row: mockTerrain.length - 1, col: mockTerrain[0].length - 1 },
            ];

            // Act & Assert
            edgePositions.forEach((position) => {
                expect(service.isOutOfBounds(position, mockTerrain)).toBe(false);
            });
        });
    });

    describe('getTileCost', () => {
        it('should return correct cost for each tile type', () => {
            // Arrange
            const grassTile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Grass };
            const iceTile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Ice };
            const waterTile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Water };
            const doorTile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Door };
            const wallTile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Wall };

            // Act & Assert
            expect(service.getTileCost(grassTile)).toBe(1);
            expect(service.getTileCost(iceTile)).toBe(0);
            expect(service.getTileCost(waterTile)).toBe(2);
            expect(service.getTileCost(doorTile)).toBe(1);
            expect(service.getTileCost(wallTile)).toBe(-1);
        });
    });

    describe('getTileAt', () => {
        it('should return the correct tile at a given position', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const position: GridCoordinate = { row: 1, col: 1 };
            const expectedTile = mockTerrain[1][1];

            // Act
            const result = service.getTileAt(position, mockTerrain);

            // Assert
            expect(result).toEqual(expectedTile);
        });

        it('should return null for out of bounds positions', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const outOfBoundsPosition: GridCoordinate = { row: 5, col: 5 };

            // Act
            const result = service.getTileAt(outOfBoundsPosition, mockTerrain);

            // Assert
            expect(result).toBeNull();
        });
    });

    describe('getPositionKey', () => {
        it('should return a string key in the format "row,col"', () => {
            // Arrange
            const position: GridCoordinate = { row: 2, col: 3 };
            const expectedKey = '2,3';

            // Act
            const result = service.getPositionKey(position);

            // Assert
            expect(result).toBe(expectedKey);
        });

        it('should handle negative coordinates correctly', () => {
            // Arrange
            const position: GridCoordinate = { row: -1, col: -2 };
            const expectedKey = '-1,-2';

            // Act
            const result = service.getPositionKey(position);

            // Assert
            expect(result).toBe(expectedKey);
        });
    });

    describe('createObjectMap', () => {
        it('should create a map with position keys', () => {
            // Arrange
            const mockObjects = createMockObjects();

            // Act
            const map = service.createObjectMap(mockObjects);

            // Assert
            expect(map.size).toBe(mockObjects.length);
            mockObjects.forEach((obj) => {
                const key = service.getPositionKey(obj.position);
                expect(map.get(key)).toBe(obj);
            });
        });

        it('should return an empty map for empty objects array', () => {
            // Arrange
            const emptyObjects: WorldObject[] = [];

            // Act
            const map = service.createObjectMap(emptyObjects);

            // Assert
            expect(map.size).toBe(0);
        });
    });

    describe('findRespawnPosition', () => {
        it('should return the spawn point if it is not occupied', () => {
            // Arrange
            const mockPlayers = createMockPlayers();
            const spawnPoint: GridCoordinate = { row: 2, col: 2 };

            // Act
            const result = service.findRespawnPosition(spawnPoint, mockPlayers);

            // Assert
            expect(result).toEqual(spawnPoint);
        });

        it('should find an adjacent unoccupied position if spawn point is occupied', () => {
            // Arrange
            const mockPlayers = createMockPlayers();
            const occupiedSpawnPoint: GridCoordinate = { row: 1, col: 1 }; // Player 1 is here

            // Act
            const result = service.findRespawnPosition(occupiedSpawnPoint, mockPlayers);

            // Assert
            expect(result).not.toEqual(occupiedSpawnPoint);

            // Should be one of the adjacent positions
            const isAdjacent = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 0, col: 2 },
                { row: 1, col: 0 },
                /* spawn */ { row: 1, col: 2 },
                { row: 2, col: 0 },
                { row: 2, col: 1 },
                { row: 2, col: 2 },
            ].some((pos) => pos.row === result.row && pos.col === result.col);

            expect(isAdjacent).toBe(true);
        });

        it('should find a position 2 spaces away if spawn and all adjacent are occupied', () => {
            // Arrange
            // Create a scenario where the spawn point and all adjacent positions are occupied
            const occupiedSpawnPoint: GridCoordinate = { row: 1, col: 1 };
            const mockPlayers = [
                ...createMockPlayers(),
                {
                    id: 'player3',
                    name: 'Player 3',
                    avatar: Avatar.BlueWarrior,
                    position: { row: 0, col: 0 },
                    spawnPoint: { row: 0, col: 0 },
                    attributeModifier: Attribute.Attack,
                    hasAbandoned: false,
                    combatsWon: 0,
                    actionsPerRound: 1,
                    attributes: {},
                    maxAttributes: {},
                } as SessionParticipant,
                {
                    id: 'player4',
                    name: 'Player 4',
                    avatar: Avatar.BlueWarrior,
                    position: { row: 0, col: 1 },
                    spawnPoint: { row: 0, col: 1 },
                    attributeModifier: Attribute.Attack,
                    hasAbandoned: false,
                    combatsWon: 0,
                    actionsPerRound: 1,
                    attributes: {},
                    maxAttributes: {},
                } as SessionParticipant,
                {
                    id: 'player5',
                    name: 'Player 5',
                    avatar: Avatar.BlueWarrior,
                    position: { row: 0, col: 2 },
                    spawnPoint: { row: 0, col: 2 },
                    attributeModifier: Attribute.Attack,
                    hasAbandoned: false,
                    combatsWon: 0,
                    actionsPerRound: 1,
                    attributes: {},
                    maxAttributes: {},
                } as SessionParticipant,
                {
                    id: 'player6',
                    name: 'Player 6',
                    avatar: Avatar.BlueWarrior,
                    position: { row: 1, col: 0 },
                    spawnPoint: { row: 1, col: 0 },
                    attributeModifier: Attribute.Attack,
                    hasAbandoned: false,
                    combatsWon: 0,
                    actionsPerRound: 1,
                    attributes: {},
                    maxAttributes: {},
                } as SessionParticipant,
                {
                    id: 'player7',
                    name: 'Player 7',
                    avatar: Avatar.BlueWarrior,
                    position: { row: 1, col: 2 },
                    spawnPoint: { row: 1, col: 2 },
                    attributeModifier: Attribute.Attack,
                    hasAbandoned: false,
                    combatsWon: 0,
                    actionsPerRound: 1,
                    attributes: {},
                    maxAttributes: {},
                } as SessionParticipant,
                {
                    id: 'player8',
                    name: 'Player 8',
                    avatar: Avatar.BlueWarrior,
                    position: { row: 2, col: 0 },
                    spawnPoint: { row: 2, col: 0 },
                    attributeModifier: Attribute.Attack,
                    hasAbandoned: false,
                    combatsWon: 0,
                    actionsPerRound: 1,
                    attributes: {},
                    maxAttributes: {},
                } as SessionParticipant,
                {
                    id: 'player9',
                    name: 'Player 9',
                    avatar: Avatar.BlueWarrior,
                    position: { row: 2, col: 1 },
                    spawnPoint: { row: 2, col: 1 },
                    attributeModifier: Attribute.Attack,
                    hasAbandoned: false,
                    combatsWon: 0,
                    actionsPerRound: 1,
                    attributes: {},
                    maxAttributes: {},
                } as SessionParticipant,
                {
                    id: 'player10',
                    name: 'Player 10',
                    avatar: Avatar.BlueWarrior,
                    position: { row: 2, col: 2 },
                    spawnPoint: { row: 2, col: 2 },
                    attributeModifier: Attribute.Attack,
                    hasAbandoned: false,
                    combatsWon: 0,
                    actionsPerRound: 1,
                    attributes: {},
                    maxAttributes: {},
                } as SessionParticipant,
            ];

            // Act
            const result = service.findRespawnPosition(occupiedSpawnPoint, mockPlayers);

            // Assert
            expect(result).toEqual({ row: 3, col: 3 });
        });
    });

    describe('getDirections', () => {
        it('should return the four cardinal directions', () => {
            // Act
            const directions = service.getDirections();

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(directions).toHaveLength(4);
            expect(directions).toEqual(
                expect.arrayContaining([
                    { row: -1, col: 0 }, // North
                    { row: 0, col: 1 }, // East
                    { row: 1, col: 0 }, // South
                    { row: 0, col: -1 }, // West
                ]),
            );
        });
    });

    // Admin/test smoke test
    describe('admin/test', () => {
        it('should perform basic grid position operations', () => {
            // Arrange
            const mockTerrain = createMockTerrain();
            const mockPlayers = createMockPlayers();
            const position: GridCoordinate = { row: 1, col: 1 };

            // Act
            const isOccupied = service.isPositionOccupied(position, mockPlayers);
            const tile = service.getTileAt(position, mockTerrain);
            const tileCost = tile ? service.getTileCost(tile) : null;

            // Assert
            expect(isOccupied).toBe(true);
            expect(tile).toBeDefined();
            expect(tileCost).toBe(0); // Ice tile
        });
    });
});
