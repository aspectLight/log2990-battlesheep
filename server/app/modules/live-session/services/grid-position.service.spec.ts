import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { GridPositionService } from './grid-position.service';

describe('GridPositionService', () => {
    let service: GridPositionService;

    const mockPlayers: SessionParticipant[] = [
        {
            id: 'player1',
            name: 'Player 1',
            avatar: Avatar.BlueWarrior,
            hasAbandoned: false,
            spawnPoint: { row: 0, col: 0 },
            position: { row: 1, col: 1 },
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 5,
                [Attribute.Speed]: 3,
            },
            maxAttributes: {
                [Attribute.Health]: 100,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 5,
                [Attribute.Speed]: 3,
            },
            attributeModifier: Attribute.Attack,
            combatsWon: 0,
            actionsPerRound: 1,
        },
        {
            id: 'player2',
            name: 'Player 2',
            avatar: Avatar.RedPawn,
            hasAbandoned: false,
            spawnPoint: { row: 0, col: 2 },
            position: { row: 0, col: 2 },
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 5,
                [Attribute.Speed]: 3,
            },
            maxAttributes: {
                [Attribute.Health]: 100,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 5,
                [Attribute.Speed]: 3,
            },
            attributeModifier: Attribute.Attack,
            combatsWon: 0,
            actionsPerRound: 1,
        },
    ];

    const mockTerrain: TerrainTile[][] = [
        [
            { position: { row: 0, col: 0 }, type: TileType.Grass },
            { position: { row: 0, col: 1 }, type: TileType.Water },
            { position: { row: 0, col: 2 }, type: TileType.Grass },
        ],
        [
            { position: { row: 1, col: 0 }, type: TileType.Wall },
            { position: { row: 1, col: 1 }, type: TileType.Grass },
            { position: { row: 1, col: 2 }, type: TileType.Door },
        ],
        [
            { position: { row: 2, col: 0 }, type: TileType.Ice },
            { position: { row: 2, col: 1 }, type: TileType.Grass },
            { position: { row: 2, col: 2 }, type: TileType.Wall },
        ],
    ];

    const mockObjects: WorldObject[] = [
        { position: { row: 0, col: 1 }, type: ItemType.Potion },
        { position: { row: 1, col: 2 }, type: ItemType.Gate },
        { position: { row: 2, col: 1 }, type: ItemType.Trap },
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
        it('should return true when position is occupied by a player', () => {
            const position: GridCoordinate = { row: 1, col: 1 };
            const result = service.isPositionOccupied(position, mockPlayers);
            expect(result).toBe(true);
        });

        it('should return false when position is not occupied by any player', () => {
            const position: GridCoordinate = { row: 2, col: 2 };
            const result = service.isPositionOccupied(position, mockPlayers);
            expect(result).toBe(false);
        });

        it('should return false when players array is empty', () => {
            const position: GridCoordinate = { row: 0, col: 0 };
            const result = service.isPositionOccupied(position, []);
            expect(result).toBe(false);
        });
    });

    describe('isPositionBlocked', () => {
        it('should return true for wall tiles', () => {
            const position: GridCoordinate = { row: 1, col: 0 };
            const result = service.isPositionBlocked(position, mockTerrain, mockObjects);
            expect(result).toBe(true);
        });

        it('should return true for positions with blocking objects like traps', () => {
            const position: GridCoordinate = { row: 2, col: 1 };
            const result = service.isPositionBlocked(position, mockTerrain, mockObjects);
            expect(result).toBe(true);
        });

        it('should return true for door tiles with gates', () => {
            const position: GridCoordinate = { row: 1, col: 2 };
            const result = service.isPositionBlocked(position, mockTerrain, mockObjects);
            expect(result).toBe(true);
        });

        it('should return false for non-blocking positions', () => {
            const position: GridCoordinate = { row: 0, col: 0 };
            const result = service.isPositionBlocked(position, mockTerrain, mockObjects);
            expect(result).toBe(false);
        });

        it('should return true for out of bounds positions', () => {
            const position: GridCoordinate = { row: 5, col: 5 };
            const result = service.isPositionBlocked(position, mockTerrain, mockObjects);
            expect(result).toBe(true);
        });

        it('should return false for doors without gates', () => {
            const position: GridCoordinate = { row: 1, col: 2 };
            const objectsWithoutGate = mockObjects.filter((obj) => obj.type !== ItemType.Gate);
            const result = service.isPositionBlocked(position, mockTerrain, objectsWithoutGate);
            expect(result).toBe(false);
        });

        it('should return false for positions with non-blocking objects', () => {
            const position: GridCoordinate = { row: 0, col: 1 };
            const result = service.isPositionBlocked(position, mockTerrain, mockObjects);
            expect(result).toBe(false);
        });
    });

    describe('isOutOfBounds', () => {
        it('should return true for positions outside terrain bounds', () => {
            const position: GridCoordinate = { row: 5, col: 5 };
            const result = service.isOutOfBounds(position, mockTerrain);
            expect(result).toBe(true);
        });

        it('should return true for negative positions', () => {
            const position: GridCoordinate = { row: -1, col: -1 };
            const result = service.isOutOfBounds(position, mockTerrain);
            expect(result).toBe(true);
        });

        it('should return false for positions within terrain bounds', () => {
            const position: GridCoordinate = { row: 1, col: 1 };
            const result = service.isOutOfBounds(position, mockTerrain);
            expect(result).toBe(false);
        });
    });

    describe('getTileCost', () => {
        it('should return correct cost for grass tiles', () => {
            const tile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Grass };
            const result = service.getTileCost(tile);
            expect(result).toBe(1);
        });

        it('should return correct cost for water tiles', () => {
            const tile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Water };
            const result = service.getTileCost(tile);
            expect(result).toBe(2);
        });

        it('should return correct cost for ice tiles', () => {
            const tile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Ice };
            const result = service.getTileCost(tile);
            expect(result).toBe(0);
        });

        it('should return -1 for wall tiles', () => {
            const tile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Wall };
            const result = service.getTileCost(tile);
            expect(result).toBe(-1);
        });

        it('should return correct cost for door tiles', () => {
            const tile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Door };
            const result = service.getTileCost(tile);
            expect(result).toBe(1);
        });
    });

    describe('getTileAt', () => {
        it('should return the tile at the specified position', () => {
            const position: GridCoordinate = { row: 0, col: 0 };
            const result = service.getTileAt(position, mockTerrain);
            expect(result).toEqual(mockTerrain[0][0]);
        });

        it('should return null for out-of-bounds positions', () => {
            const position: GridCoordinate = { row: 5, col: 5 };
            const result = service.getTileAt(position, mockTerrain);
            expect(result).toBeNull();
        });
    });

    describe('getPositionKey', () => {
        it('should return a string in the format "row,col"', () => {
            const position: GridCoordinate = { row: 1, col: 2 };
            const result = service.getPositionKey(position);
            expect(result).toBe('1,2');
        });
    });

    describe('createObjectMap', () => {
        it('should create a map of position keys to objects', () => {
            const map = service.createObjectMap(mockObjects);
            expect(map.size).toBe(mockObjects.length);
            expect(map.get('0,1')).toEqual(mockObjects[0]);
            expect(map.get('1,2')).toEqual(mockObjects[1]);
            expect(map.get('2,1')).toEqual(mockObjects[2]);
        });

        it('should return an empty map for empty objects array', () => {
            const map = service.createObjectMap([]);
            expect(map.size).toBe(0);
        });
    });

    describe('findRespawnPosition', () => {
        it('should return the spawn point if it is not occupied', () => {
            const spawnPoint: GridCoordinate = { row: 2, col: 2 };
            const result = service.findRespawnPosition(spawnPoint, mockPlayers);
            expect(result).toEqual(spawnPoint);
        });

        it('should find an adjacent position if spawn point is occupied', () => {
            const spawnPoint: GridCoordinate = { row: 1, col: 1 }; // Occupied by player1
            const result = service.findRespawnPosition(spawnPoint, mockPlayers);

            // Result should be one of the adjacent positions that is not occupied
            const adjacentPositions = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 0, col: 2 },
                { row: 1, col: 0 },
                { row: 1, col: 2 },
                { row: 2, col: 0 },
                { row: 2, col: 1 },
                { row: 2, col: 2 },
            ];

            // Exclude positions occupied by players
            const validPositions = adjacentPositions.filter(
                (pos) => (pos) => !mockPlayers.some((p) => p.position.row === pos.row && p.position.col === pos.col),
            );

            // Result should be one of the valid positions
            const isValidPosition = validPositions.some((pos) => pos.row === result.row && pos.col === result.col);

            expect(isValidPosition).toBe(true);
        });

        it('should use a fallback position if all adjacent positions are occupied', () => {
            // Create players occupying all adjacent positions
            const occupiedSpawn: GridCoordinate = { row: 1, col: 1 };
            const playersOccupyingAllAdjacent = [
                { ...mockPlayers[0], position: occupiedSpawn },
                { ...mockPlayers[0], id: 'p1', position: { row: 0, col: 0 } },
                { ...mockPlayers[0], id: 'p2', position: { row: 0, col: 1 } },
                { ...mockPlayers[0], id: 'p3', position: { row: 0, col: 2 } },
                { ...mockPlayers[0], id: 'p4', position: { row: 1, col: 0 } },
                { ...mockPlayers[0], id: 'p5', position: { row: 1, col: 2 } },
                { ...mockPlayers[0], id: 'p6', position: { row: 2, col: 0 } },
                { ...mockPlayers[0], id: 'p7', position: { row: 2, col: 1 } },
                { ...mockPlayers[0], id: 'p8', position: { row: 2, col: 2 } },
            ];

            const result = service.findRespawnPosition(occupiedSpawn, playersOccupyingAllAdjacent);

            // Should use fallback position
            expect(result).toEqual({ row: occupiedSpawn.row + 2, col: occupiedSpawn.col + 2 });
        });
    });

    describe('getDirections', () => {
        it('should return an array with the four cardinal directions', () => {
            const directions = service.getDirections();
            expect(directions).toEqual([
                { row: -1, col: 0 }, // Up
                { row: 0, col: 1 }, // Right
                { row: 1, col: 0 }, // Down
                { row: 0, col: -1 }, // Left
            ]);
        });
    });
});
