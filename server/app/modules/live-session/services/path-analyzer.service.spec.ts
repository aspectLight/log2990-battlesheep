import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { PathAnalyzerService, PositionValidationParams } from './path-analyzer.service';

describe('PathAnalyzerService', () => {
    let service: PathAnalyzerService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [PathAnalyzerService],
        }).compile();

        service = module.get<PathAnalyzerService>(PathAnalyzerService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('getPositionKey', () => {
        it('should generate a position key', () => {
            const position: GridCoordinate = { row: 1, col: 2 };
            expect(service.getPositionKey(position)).toBe('1,2');
        });

        it('should handle zero coordinates', () => {
            const position: GridCoordinate = { row: 0, col: 0 };
            expect(service.getPositionKey(position)).toBe('0,0');
        });
    });

    describe('isSamePosition', () => {
        it('should return true for identical positions', () => {
            const pos1: GridCoordinate = { row: 1, col: 2 };
            const pos2: GridCoordinate = { row: 1, col: 2 };
            expect(service.isSamePosition(pos1, pos2)).toBe(true);
        });

        it('should return false for different positions', () => {
            const pos1: GridCoordinate = { row: 1, col: 2 };
            const pos2: GridCoordinate = { row: 2, col: 1 };
            expect(service.isSamePosition(pos1, pos2)).toBe(false);
        });
    });

    describe('createObjectMap', () => {
        it('should create a map of objects by position', () => {
            const objects: WorldObject[] = [
                { position: { row: 1, col: 2 }, type: ItemType.Potion },
                { position: { row: 3, col: 4 }, type: ItemType.Trap },
            ];
            const map = service.createObjectMap(objects);
            expect(map.size).toBe(2);
            expect(map.get('1,2')).toEqual({ position: { row: 1, col: 2 }, type: ItemType.Potion });
            expect(map.get('3,4')).toEqual({ position: { row: 3, col: 4 }, type: ItemType.Trap });
        });
    });

    describe('isOutOfBounds', () => {
        it('should return false for positions within bounds', () => {
            const position: GridCoordinate = { row: 1, col: 1 };
            const terrain: TerrainTile[][] = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                    { position: { row: 0, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                    { position: { row: 1, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 2, col: 0 }, type: TileType.Grass },
                    { position: { row: 2, col: 1 }, type: TileType.Grass },
                    { position: { row: 2, col: 2 }, type: TileType.Grass },
                ],
            ];
            expect(service.isOutOfBounds(position, terrain)).toBe(false);
        });

        it('should return true for row out of bounds', () => {
            const position: GridCoordinate = { row: 3, col: 1 };
            const terrain: TerrainTile[][] = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                    { position: { row: 0, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                    { position: { row: 1, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 2, col: 0 }, type: TileType.Grass },
                    { position: { row: 2, col: 1 }, type: TileType.Grass },
                    { position: { row: 2, col: 2 }, type: TileType.Grass },
                ],
            ];
            expect(service.isOutOfBounds(position, terrain)).toBe(true);
        });

        it('should return true for column out of bounds', () => {
            const position: GridCoordinate = { row: 1, col: 3 };
            const terrain: TerrainTile[][] = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                    { position: { row: 0, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                    { position: { row: 1, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 2, col: 0 }, type: TileType.Grass },
                    { position: { row: 2, col: 1 }, type: TileType.Grass },
                    { position: { row: 2, col: 2 }, type: TileType.Grass },
                ],
            ];
            expect(service.isOutOfBounds(position, terrain)).toBe(true);
        });

        it('should return true for negative indices', () => {
            const position: GridCoordinate = { row: -1, col: 1 };
            const terrain: TerrainTile[][] = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                    { position: { row: 0, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                    { position: { row: 1, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 2, col: 0 }, type: TileType.Grass },
                    { position: { row: 2, col: 1 }, type: TileType.Grass },
                    { position: { row: 2, col: 2 }, type: TileType.Grass },
                ],
            ];
            expect(service.isOutOfBounds(position, terrain)).toBe(true);
        });
    });

    describe('isPositionOccupiedByPlayer', () => {
        it('should return true if position is occupied by an active player', () => {
            const position: GridCoordinate = { row: 1, col: 2 };
            const players: SessionParticipant[] = [createMockPlayer({ row: 1, col: 2 }, false), createMockPlayer({ row: 3, col: 4 }, false)];
            expect(service.isPositionOccupiedByPlayer(position, players)).toBe(true);
        });

        it('should return false if position is not occupied by any player', () => {
            const position: GridCoordinate = { row: 5, col: 6 };
            const players: SessionParticipant[] = [createMockPlayer({ row: 1, col: 2 }, false), createMockPlayer({ row: 3, col: 4 }, false)];
            expect(service.isPositionOccupiedByPlayer(position, players)).toBe(false);
        });

        it('should return false if player at position has abandoned', () => {
            const position: GridCoordinate = { row: 1, col: 2 };
            const players: SessionParticipant[] = [createMockPlayer({ row: 1, col: 2 }, true), createMockPlayer({ row: 3, col: 4 }, false)];
            expect(service.isPositionOccupiedByPlayer(position, players)).toBe(false);
        });
    });

    describe('getTileCost', () => {
        it('should return correct cost for ice tile', () => {
            const tile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Ice };
            expect(service.getTileCost(tile)).toBe(0);
        });

        it('should return correct cost for grass tile', () => {
            const tile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Grass };
            expect(service.getTileCost(tile)).toBe(1);
        });

        it('should return correct cost for door tile', () => {
            const tile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Door };
            expect(service.getTileCost(tile)).toBe(1);
        });

        it('should return correct cost for water tile', () => {
            const tile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Water };
            expect(service.getTileCost(tile)).toBe(2);
        });

        it('should return -1 for wall tile', () => {
            const tile: TerrainTile = { position: { row: 0, col: 0 }, type: TileType.Wall };
            expect(service.getTileCost(tile)).toBe(-1);
        });
    });

    describe('isBlockingObject', () => {
        it('should return true for trap item', () => {
            expect(service.isBlockingObject(ItemType.Trap)).toBe(true);
        });

        it('should return true for gate item', () => {
            expect(service.isBlockingObject(ItemType.Gate)).toBe(true);
        });

        it('should return false for potion item', () => {
            expect(service.isBlockingObject(ItemType.Potion)).toBe(false);
        });
    });

    describe('isValidPositionForPath', () => {
        it('should return false for out of bounds position', () => {
            const terrain: TerrainTile[][] = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                ],
            ];
            const validationParams: PositionValidationParams = {
                position: { row: 5, col: 5 },
                terrainContext: {
                    terrain,
                    objects: [],
                    objectMap: new Map(),
                },
            };
            expect(service.isValidPositionForPath(validationParams)).toBe(false);
        });

        it('should return false for wall tile', () => {
            const terrain: TerrainTile[][] = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Wall },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                ],
            ];
            const validationParams: PositionValidationParams = {
                position: { row: 1, col: 0 },
                terrainContext: {
                    terrain,
                    objects: [],
                    objectMap: new Map(),
                },
            };
            expect(service.isValidPositionForPath(validationParams)).toBe(false);
        });

        it('should return false for position occupied by player', () => {
            const terrain: TerrainTile[][] = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                ],
            ];
            const players: SessionParticipant[] = [createMockPlayer({ row: 0, col: 1 }, false)];
            const validationParams: PositionValidationParams = {
                position: { row: 0, col: 1 },
                terrainContext: {
                    terrain,
                    objects: [],
                    objectMap: new Map(),
                },
                otherPlayers: players,
            };
            expect(service.isValidPositionForPath(validationParams)).toBe(false);
        });

        it('should return false for position with blocking object', () => {
            const terrain: TerrainTile[][] = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                ],
            ];
            const objects: WorldObject[] = [{ position: { row: 0, col: 1 }, type: ItemType.Trap }];
            const objectMap = service.createObjectMap(objects);
            const validationParams: PositionValidationParams = {
                position: { row: 0, col: 1 },
                terrainContext: {
                    terrain,
                    objects,
                    objectMap,
                },
            };
            expect(service.isValidPositionForPath(validationParams)).toBe(false);
        });

        it('should return true for valid passable position', () => {
            const terrain: TerrainTile[][] = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                ],
            ];
            const validationParams: PositionValidationParams = {
                position: { row: 0, col: 0 },
                terrainContext: {
                    terrain,
                    objects: [],
                    objectMap: new Map(),
                },
            };
            expect(service.isValidPositionForPath(validationParams)).toBe(true);
        });
    });

    describe('calculateMovementCost', () => {
        it('should calculate tile cost for given position', () => {
            const terrain: TerrainTile[][] = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Ice },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Water },
                    { position: { row: 1, col: 1 }, type: TileType.Door },
                ],
            ];

            expect(service.calculateMovementCost({ row: 0, col: 0 }, terrain)).toBe(0); // Ice
            expect(service.calculateMovementCost({ row: 0, col: 1 }, terrain)).toBe(1); // Grass
            expect(service.calculateMovementCost({ row: 1, col: 0 }, terrain)).toBe(2); // Water
            expect(service.calculateMovementCost({ row: 1, col: 1 }, terrain)).toBe(1); // Door
        });
    });
});

// Helper function to create mock players
function createMockPlayer(position: GridCoordinate, hasAbandoned: boolean): SessionParticipant {
    return {
        id: 'player-id',
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        spawnPoint: { row: 0, col: 0 },
        position,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 5,
            [Attribute.Health]: 5,
            [Attribute.Speed]: 5,
        },
        maxAttributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Health]: 10,
            [Attribute.Speed]: 10,
        },
        combatsWon: 0,
        hasAbandoned,
        actionsPerRound: 1,
    };
}
