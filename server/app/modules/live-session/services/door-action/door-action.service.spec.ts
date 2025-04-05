import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile } from '@app/modules/live-session/models/world-map.model';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { DoorActionService } from './door-action.service';

describe('DoorActionService', () => {
    let service: DoorActionService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [DoorActionService],
        }).compile();

        service = module.get<DoorActionService>(DoorActionService);
    });

    describe('getDoorActions', () => {
        // Create test data
        const createMockPlayer = (row: number, col: number): SessionParticipant => {
            return {
                id: 'player-1',
                name: 'Test Player',
                avatar: 'test-avatar' as any,
                spawnPoint: { row, col },
                position: { row, col },
                attributeModifier: 'health' as any,
                attributes: {
                    health: 10,
                    speed: 5,
                    attack: 3,
                    defense: 2
                },
                maxAttributes: {
                    health: 10,
                    speed: 5,
                    attack: 3,
                    defense: 2
                },
                combatsWon: 0,
                hasAbandoned: false,
                actionsPerRound: 1,
            };
        };

        const createMockTile = (row: number, col: number, type: TileType, doorState?: DoorState): TerrainTile => {
            return {
                position: { row, col },
                type,
                doorState,
            };
        };

        it('should return an empty array if adjacentPositions is empty', () => {
            // Arrange
            const adjacentPositions: GridCoordinate[] = [];
            const terrain: TerrainTile[][] = [];
            const allPlayers: SessionParticipant[] = [];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([]);
        });

        it('should return an empty array if no valid door tiles are found', () => {
            // Arrange
            const playerPosition: GridCoordinate = { row: 1, col: 1 };
            const adjacentPositions: GridCoordinate[] = [
                { row: 0, col: 1 }, // North
                { row: 1, col: 2 }, // East
                { row: 2, col: 1 }, // South
                { row: 1, col: 0 }, // West
                playerPosition,
            ];

            const terrain: TerrainTile[][] = [
                [createMockTile(0, 0, TileType.Wall), createMockTile(0, 1, TileType.Wall), createMockTile(0, 2, TileType.Wall)],
                [createMockTile(1, 0, TileType.Wall), createMockTile(1, 1, TileType.Grass), createMockTile(1, 2, TileType.Wall)],
                [createMockTile(2, 0, TileType.Wall), createMockTile(2, 1, TileType.Wall), createMockTile(2, 2, TileType.Wall)],
            ];

            const allPlayers: SessionParticipant[] = [createMockPlayer(1, 1)];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([]);
        });

        it('should return toggle door actions for valid door tiles', () => {
            // Arrange
            const playerPosition: GridCoordinate = { row: 1, col: 1 };
            const doorPosition: GridCoordinate = { row: 0, col: 1 }; // Door to the north
            
            const adjacentPositions: GridCoordinate[] = [
                doorPosition, // North
                { row: 1, col: 2 }, // East
                { row: 2, col: 1 }, // South
                { row: 1, col: 0 }, // West
                playerPosition,
            ];

            const terrain: TerrainTile[][] = [
                [createMockTile(0, 0, TileType.Wall), createMockTile(0, 1, TileType.Door, DoorState.Closed), createMockTile(0, 2, TileType.Wall)],
                [createMockTile(1, 0, TileType.Wall), createMockTile(1, 1, TileType.Grass), createMockTile(1, 2, TileType.Wall)],
                [createMockTile(2, 0, TileType.Wall), createMockTile(2, 1, TileType.Wall), createMockTile(2, 2, TileType.Wall)],
            ];

            const allPlayers: SessionParticipant[] = [createMockPlayer(1, 1)];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([
                {
                    type: GameplayActionType.ToggleDoor,
                    targetPosition: doorPosition,
                },
            ]);
        });

        it('should not return toggle door action if door is in the same row as player', () => {
            // Arrange
            const playerPosition: GridCoordinate = { row: 1, col: 1 };
            const doorPosition: GridCoordinate = { row: 1, col: 2 }; // Door to the east (same row)
            
            const adjacentPositions: GridCoordinate[] = [
                { row: 0, col: 1 }, // North
                doorPosition, // East
                { row: 2, col: 1 }, // South
                { row: 1, col: 0 }, // West
                playerPosition,
            ];

            const terrain: TerrainTile[][] = [
                [createMockTile(0, 0, TileType.Wall), createMockTile(0, 1, TileType.Wall), createMockTile(0, 2, TileType.Wall)],
                [createMockTile(1, 0, TileType.Wall), createMockTile(1, 1, TileType.Grass), createMockTile(1, 2, TileType.Door, DoorState.Closed)],
                [createMockTile(2, 0, TileType.Wall), createMockTile(2, 1, TileType.Wall), createMockTile(2, 2, TileType.Wall)],
            ];

            const allPlayers: SessionParticipant[] = [createMockPlayer(1, 1)];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([]);
        });

        it('should not return toggle door action if door is not in the same column as player', () => {
            // Arrange
            const playerPosition: GridCoordinate = { row: 1, col: 1 };
            const doorPosition: GridCoordinate = { row: 0, col: 2 }; // Door to the northeast (different column)
            
            const adjacentPositions: GridCoordinate[] = [
                { row: 0, col: 1 }, // North
                { row: 1, col: 2 }, // East
                { row: 2, col: 1 }, // South
                { row: 1, col: 0 }, // West
                doorPosition, // Added door position
                playerPosition,
            ];

            const terrain: TerrainTile[][] = [
                [createMockTile(0, 0, TileType.Wall), createMockTile(0, 1, TileType.Wall), createMockTile(0, 2, TileType.Door, DoorState.Closed)],
                [createMockTile(1, 0, TileType.Wall), createMockTile(1, 1, TileType.Grass), createMockTile(1, 2, TileType.Wall)],
                [createMockTile(2, 0, TileType.Wall), createMockTile(2, 1, TileType.Wall), createMockTile(2, 2, TileType.Wall)],
            ];

            const allPlayers: SessionParticipant[] = [createMockPlayer(1, 1)];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([]);
        });

        it('should not return toggle door action if a player is on an open door', () => {
            // Arrange
            const playerPosition: GridCoordinate = { row: 1, col: 1 };
            const doorPosition: GridCoordinate = { row: 0, col: 1 }; // Door to the north
            
            const adjacentPositions: GridCoordinate[] = [
                doorPosition, // North
                { row: 1, col: 2 }, // East
                { row: 2, col: 1 }, // South
                { row: 1, col: 0 }, // West
                playerPosition,
            ];

            const terrain: TerrainTile[][] = [
                [createMockTile(0, 0, TileType.Wall), createMockTile(0, 1, TileType.Door, DoorState.Open), createMockTile(0, 2, TileType.Wall)],
                [createMockTile(1, 0, TileType.Wall), createMockTile(1, 1, TileType.Grass), createMockTile(1, 2, TileType.Wall)],
                [createMockTile(2, 0, TileType.Wall), createMockTile(2, 1, TileType.Wall), createMockTile(2, 2, TileType.Wall)],
            ];

            // Player on the door
            const playerOnDoor = createMockPlayer(0, 1);
            const allPlayers: SessionParticipant[] = [createMockPlayer(1, 1), playerOnDoor];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([]);
        });

        it('should return toggle door action for a closed door with a player on it', () => {
            // Arrange
            const playerPosition: GridCoordinate = { row: 1, col: 1 };
            const doorPosition: GridCoordinate = { row: 0, col: 1 }; // Door to the north
            
            const adjacentPositions: GridCoordinate[] = [
                doorPosition, // North
                { row: 1, col: 2 }, // East
                { row: 2, col: 1 }, // South
                { row: 1, col: 0 }, // West
                playerPosition,
            ];

            const terrain: TerrainTile[][] = [
                [createMockTile(0, 0, TileType.Wall), createMockTile(0, 1, TileType.Door, DoorState.Closed), createMockTile(0, 2, TileType.Wall)],
                [createMockTile(1, 0, TileType.Wall), createMockTile(1, 1, TileType.Grass), createMockTile(1, 2, TileType.Wall)],
                [createMockTile(2, 0, TileType.Wall), createMockTile(2, 1, TileType.Wall), createMockTile(2, 2, TileType.Wall)],
            ];

            // Player on the door
            const playerOnDoor = createMockPlayer(0, 1);
            const allPlayers: SessionParticipant[] = [createMockPlayer(1, 1), playerOnDoor];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([
                {
                    type: GameplayActionType.ToggleDoor,
                    targetPosition: doorPosition,
                },
            ]);
        });

        it('should return an empty array if the tile at the position is outside the grid', () => {
            // Arrange
            const playerPosition: GridCoordinate = { row: 1, col: 1 };
            const outOfBoundsPosition: GridCoordinate = { row: -1, col: 1 }; // Out of bounds
            
            const adjacentPositions: GridCoordinate[] = [
                outOfBoundsPosition,
                playerPosition,
            ];

            const terrain: TerrainTile[][] = [
                [createMockTile(0, 0, TileType.Wall), createMockTile(0, 1, TileType.Wall), createMockTile(0, 2, TileType.Wall)],
                [createMockTile(1, 0, TileType.Wall), createMockTile(1, 1, TileType.Grass), createMockTile(1, 2, TileType.Wall)],
            ];

            const allPlayers: SessionParticipant[] = [createMockPlayer(1, 1)];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([]);
        });

        it('should handle an empty terrain array', () => {
            // Arrange
            const playerPosition: GridCoordinate = { row: 1, col: 1 };
            const adjacentPositions: GridCoordinate[] = [
                { row: 0, col: 1 }, // North
                playerPosition,
            ];

            const terrain: TerrainTile[][] = [];
            const allPlayers: SessionParticipant[] = [createMockPlayer(1, 1)];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([]);
        });

        it('should handle a sparse terrain array', () => {
            // Arrange
            const playerPosition: GridCoordinate = { row: 1, col: 1 };
            const adjacentPositions: GridCoordinate[] = [
                { row: 0, col: 1 }, // North
                playerPosition,
            ];

            // Create a sparse array with undefined rows
            const terrain: TerrainTile[][] = [];
            terrain[0] = [createMockTile(0, 0, TileType.Wall), createMockTile(0, 1, TileType.Wall)];
            // terrain[1] is undefined

            const allPlayers: SessionParticipant[] = [createMockPlayer(1, 1)];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([]);
        });

        it('should correctly calculate player position from adjacent positions', () => {
            // Arrange
            // Use multiple adjacent positions to test position calculation
            const adjacentPositions: GridCoordinate[] = [
                { row: 0, col: 1 }, // North
                { row: 1, col: 2 }, // East
                { row: 2, col: 1 }, // South
                { row: 1, col: 0 }, // West
            ];
            
            // Expected calculated position would be (1,1) - the center of these positions
            const doorPosition: GridCoordinate = { row: 0, col: 1 }; // Door to the north
            
            const terrain: TerrainTile[][] = [
                [createMockTile(0, 0, TileType.Wall), createMockTile(0, 1, TileType.Door, DoorState.Closed), createMockTile(0, 2, TileType.Wall)],
                [createMockTile(1, 0, TileType.Wall), createMockTile(1, 1, TileType.Grass), createMockTile(1, 2, TileType.Wall)],
                [createMockTile(2, 0, TileType.Wall), createMockTile(2, 1, TileType.Wall), createMockTile(2, 2, TileType.Wall)],
            ];

            const allPlayers: SessionParticipant[] = [createMockPlayer(1, 1)];

            // Act
            const result = service.getDoorActions(adjacentPositions, terrain, allPlayers);

            // Assert
            expect(result).toEqual([
                {
                    type: GameplayActionType.ToggleDoor,
                    targetPosition: doorPosition,
                },
            ]);
        });
    });
}); 