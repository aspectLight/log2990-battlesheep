import { RESPAWN_DELAY_MS } from '@app/modules/live-session/constants/player-respawn.constants';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { PlayerRespawnService } from '@app/modules/live-session/services/player-respawn/player-respawn.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';

// Constants to address magic number warnings
const MAP_SIZE = 10;
const MAP_CENTER = 5;
const MOCK_RANDOM_VALUES = {
    center: 0.5,
    wallPosition: 0.2,
    waterPosition: 0.3,
    validPosition: 0.4,
};

describe('PlayerRespawnService', () => {
    let service: PlayerRespawnService;
    let playerManagerMock: jest.Mocked<PlayerManager>;
    let sessionOrchestratorMock: jest.Mocked<LiveSessionOrchestrator>;
    let eventBusMock: jest.Mocked<EventBusService>;

    // Test constants
    const CHANNEL_ID = 'test-channel';
    const PLAYER_ID = 'player-id';
    const PLAYER_SPAWN = { row: 1, col: 1 };

    // Mock session
    const mockParticipant = {
        id: PLAYER_ID,
        name: 'Test Player',
        avatar: Avatar.RedWarrior,
        spawnPoint: PLAYER_SPAWN,
        position: { row: 10, col: 10 },
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 3,
            [Attribute.Speed]: 8,
        },
        maxAttributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 3,
            [Attribute.Speed]: 8,
        },
        hasAbandoned: false,
        combatsWon: 0,
        actionsPerRound: 1,
        inventory: [],
    };

    const mockTile = (type: TileType): TerrainTile => {
        const tile: TerrainTile = { type, position: { row: 0, col: 0 } };
        if (type === TileType.Door) {
            tile.doorState = DoorState.Closed;
        }
        return tile;
    };

    const createMockSession = (includePlayer = true, includeWorldMap = true): LiveSession => {
        const mockTerrain = Array(MAP_SIZE)
            .fill(null)
            .map(() =>
                Array(MAP_SIZE)
                    .fill(null)
                    .map(() => mockTile(TileType.Grass)),
            );
        // Add some walls and doors
        mockTerrain[2][2] = mockTile(TileType.Wall);
        mockTerrain[3][3] = mockTile(TileType.Door);

        return {
            channelId: CHANNEL_ID,
            roomId: CHANNEL_ID,
            hostId: 'host-id',
            participants: includePlayer ? [mockParticipant] : [],
            worldMap: includeWorldMap
                ? {
                      terrain: mockTerrain,
                      width: MAP_SIZE,
                      height: MAP_SIZE,
                      size: GameSize.Medium,
                      objects: [] as WorldObject[],
                  }
                : undefined,
            state: {
                isActive: true,
                currentTurn: 1,
                turnTimeRemaining: 30,
                currentTurnPlayerId: PLAYER_ID,
                nextPlayerId: null,
                activeParticipantCount: includePlayer ? 1 : 0,
                debugModeEnabled: false,
            },
            config: {
                size: GameSize.Medium,
                numberOfPlayers: includePlayer ? 1 : 0,
            },
        } as unknown as LiveSession;
    };

    beforeEach(async () => {
        // Create mocks for all dependencies
        playerManagerMock = {
            updatePosition: jest.fn(),
        } as unknown as jest.Mocked<PlayerManager>;

        sessionOrchestratorMock = {
            getSession: jest.fn().mockReturnValue(createMockSession()),
        } as unknown as jest.Mocked<LiveSessionOrchestrator>;

        eventBusMock = {
            emit: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerRespawnService,
                { provide: PlayerManager, useValue: playerManagerMock },
                { provide: LiveSessionOrchestrator, useValue: sessionOrchestratorMock },
                { provide: EventBusService, useValue: eventBusMock },
            ],
        }).compile();

        service = module.get<PlayerRespawnService>(PlayerRespawnService);

        // Mock Math.random for predictable random positions
        jest.spyOn(Math, 'random').mockReturnValue(MOCK_RANDOM_VALUES.center);

        // Setup fake timers for setTimeout
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.clearAllMocks();
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('respawnPlayer', () => {
        it('should respawn player to their spawn point', () => {
            // Act
            service.respawnPlayer(CHANNEL_ID, PLAYER_ID);

            // Fast-forward timer to execute setTimeout callback
            jest.advanceTimersByTime(RESPAWN_DELAY_MS);

            // Assert
            expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(CHANNEL_ID);
            expect(playerManagerMock.updatePosition).toHaveBeenCalledWith(CHANNEL_ID, PLAYER_ID, PLAYER_SPAWN);
            expect(eventBusMock.emit).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, {
                type: PlayerEventType.PositionUpdated,
                channelId: CHANNEL_ID,
                playerId: PLAYER_ID,
                positionUpdate: PLAYER_SPAWN,
                updateType: PositionUpdateType.CombatRespawn,
            });
        });

        it('should do nothing if session does not exist', () => {
            // Arrange
            sessionOrchestratorMock.getSession.mockReturnValueOnce(null);

            // Act
            service.respawnPlayer(CHANNEL_ID, PLAYER_ID);
            jest.advanceTimersByTime(RESPAWN_DELAY_MS);

            // Assert
            expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(CHANNEL_ID);
            expect(playerManagerMock.updatePosition).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });

        it('should do nothing if unable to determine respawn location', () => {
            // Arrange
            sessionOrchestratorMock.getSession.mockReturnValueOnce(createMockSession(false, false));

            // Act
            service.respawnPlayer(CHANNEL_ID, PLAYER_ID);
            jest.advanceTimersByTime(RESPAWN_DELAY_MS);

            // Assert
            expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(CHANNEL_ID);
            expect(playerManagerMock.updatePosition).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });
    });

    describe('determineRespawnLocation', () => {
        it('should use player spawn point when available', () => {
            // Act
            const result = (
                service as unknown as { determineRespawnLocation(session: LiveSession, playerId: string): GridCoordinate | null }
            ).determineRespawnLocation(createMockSession(), PLAYER_ID);

            // Assert
            expect(result).toEqual(PLAYER_SPAWN);
        });

        it('should find random walkable position when player has no spawn point', () => {
            // Arrange
            // Create a new mock session with participant that has no spawnPoint
            const mockSessionNoSpawn = createMockSession(false);
            const participantWithoutSpawn = {
                id: 'player1',
                name: 'Player 1',
                avatar: Avatar.BlueWarrior,
                position: { row: 0, col: 0 },
                attributeModifier: Attribute.Attack,
                attributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Speed]: 5,
                },
                maxAttributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Speed]: 5,
                },
                hasAbandoned: false,
                combatsWon: 0,
                actionsPerRound: 2,
                spawnPoint: undefined,
                inventory: [],
            };
            mockSessionNoSpawn.participants = [participantWithoutSpawn];

            jest.spyOn(
                service as unknown as { findRandomWalkablePosition(session: LiveSession): GridCoordinate | null },
                'findRandomWalkablePosition',
            ).mockReturnValueOnce({ row: 4, col: 4 });

            // Act
            const result = (
                service as unknown as { determineRespawnLocation(session: LiveSession, playerId: string): GridCoordinate | null }
            ).determineRespawnLocation(mockSessionNoSpawn, PLAYER_ID);

            // Assert
            expect(result).toEqual({ row: 4, col: 4 });
            expect(
                (service as unknown as { findRandomWalkablePosition(session: LiveSession): GridCoordinate | null }).findRandomWalkablePosition,
            ).toHaveBeenCalledWith(mockSessionNoSpawn);
        });

        it('should return null when player not found and no random position available', () => {
            // Arrange
            const mockSessionEmpty = createMockSession(false, false);
            jest.spyOn(
                service as unknown as { findRandomWalkablePosition(session: LiveSession): GridCoordinate | null },
                'findRandomWalkablePosition',
            ).mockReturnValueOnce(null);

            // Act
            const result = (
                service as unknown as { determineRespawnLocation(session: LiveSession, playerId: string): GridCoordinate | null }
            ).determineRespawnLocation(mockSessionEmpty, 'non-existent-id');

            // Assert
            expect(result).toBeNull();
        });
    });

    describe('findRandomWalkablePosition', () => {
        it('should find a random walkable position', () => {
            // Arrange
            Math.random = jest
                .fn()
                .mockReturnValueOnce(MOCK_RANDOM_VALUES.center) // row = 5
                .mockReturnValueOnce(MOCK_RANDOM_VALUES.center); // col = 5

            // Act
            const result = (
                service as unknown as { findRandomWalkablePosition(session: LiveSession): GridCoordinate | null }
            ).findRandomWalkablePosition(createMockSession());

            // Assert
            expect(result).toEqual({ row: MAP_CENTER, col: MAP_CENTER });
        });

        it('should skip wall and door tiles', () => {
            // Arrange
            Math.random = jest
                .fn()
                .mockReturnValueOnce(MOCK_RANDOM_VALUES.wallPosition) // row = 2
                .mockReturnValueOnce(MOCK_RANDOM_VALUES.wallPosition) // col = 2 (wall)
                .mockReturnValueOnce(MOCK_RANDOM_VALUES.waterPosition) // row = 3
                .mockReturnValueOnce(MOCK_RANDOM_VALUES.waterPosition) // col = 3 (door)
                .mockReturnValueOnce(MOCK_RANDOM_VALUES.validPosition) // row = 4
                .mockReturnValueOnce(MOCK_RANDOM_VALUES.validPosition); // col = 4 (ground)

            // Act
            const result = (
                service as unknown as { findRandomWalkablePosition(session: LiveSession): GridCoordinate | null }
            ).findRandomWalkablePosition(createMockSession());

            // Assert
            expect(result).toEqual({ row: 4, col: 4 });
        });

        it('should use first player spawn point if random attempts fail', () => {
            // Arrange
            // Mock random to always give walls
            Math.random = jest.fn().mockReturnValue(MOCK_RANDOM_VALUES.wallPosition); // Always row=2, col=2 which is a wall

            // Act
            const result = (
                service as unknown as { findRandomWalkablePosition(session: LiveSession): GridCoordinate | null }
            ).findRandomWalkablePosition(createMockSession());

            // Assert
            expect(result).toEqual(PLAYER_SPAWN);
        });

        it('should use center of map if no players and random attempts fail', () => {
            // Arrange
            // Mock random to always give walls
            Math.random = jest.fn().mockReturnValue(MOCK_RANDOM_VALUES.wallPosition); // Always row=2, col=2 which is a wall
            const mockSessionNoPlayers = createMockSession(false, true);

            // Act
            const result = (
                service as unknown as { findRandomWalkablePosition(session: LiveSession): GridCoordinate | null }
            ).findRandomWalkablePosition(mockSessionNoPlayers);

            // Assert
            expect(result).toEqual({ row: MAP_CENTER, col: MAP_CENTER }); // Center of 10x10 map
        });

        it('should return null if world map is missing', () => {
            // Act
            const result = (
                service as unknown as { findRandomWalkablePosition(session: LiveSession): GridCoordinate | null }
            ).findRandomWalkablePosition(createMockSession(true, false));

            // Assert
            expect(result).toBeNull();
        });
    });
});
