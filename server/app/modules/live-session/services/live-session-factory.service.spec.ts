import { Game } from '@app/modules/game/models/game.schema';
import { ParticipantInitialState } from '@app/modules/live-session/models/participant.model';
import { SessionCreationParams } from '@app/modules/live-session/models/session.model';
import { LiveSessionFactory } from '@app/modules/live-session/services/live-session-factory.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Model } from 'mongoose';

describe('LiveSessionFactory', () => {
    let service: LiveSessionFactory;
    let gameModelMock: Model<Game>;
    let queryMock;
    let leanMock;

    // Test constants
    const mockGameId = 'test-game-id';
    const mockChannelId = 'test-channel';
    const mockHostId = 'host-1';
    const mockPlayerId = 'player-1';

    // Constants to avoid magic numbers
    const MAX_PARTICIPANTS = 3;
    const OBSTACLE_POSITION = 3;

    // Mock game data
    const mockGameData = {
        _id: mockGameId,
        size: GameSize.Small,
        tiles: [
            [
                { position: { row: 0, col: 0 }, type: TileType.Grass },
                { position: { row: 0, col: 1 }, type: TileType.Grass },
            ],
            [
                { position: { row: 1, col: 0 }, type: TileType.Grass },
                { position: { row: 1, col: 1 }, type: TileType.Grass },
            ],
        ],
        items: [
            { position: { row: 0, col: 0 }, type: ItemType.SpawnPoint },
            { position: { row: 1, col: 1 }, type: ItemType.SpawnPoint },
            { position: { row: 0, col: 1 }, type: ItemType.Potion },
        ],
    };

    // Mock participants
    const mockParticipants: ParticipantInitialState[] = [
        {
            id: mockPlayerId,
            name: 'Player 1',
            avatar: Avatar.BlueWarrior,
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
                [Attribute.Health]: 100,
                [Attribute.Speed]: 5,
            },
        },
        {
            id: mockHostId,
            name: 'Host',
            avatar: Avatar.BlueArcher,
            attributeModifier: Attribute.Defense,
            attributes: {
                [Attribute.Attack]: 8,
                [Attribute.Defense]: 12,
                [Attribute.Health]: 100,
                [Attribute.Speed]: 6,
            },
        },
    ];

    // Create mock session creation params
    const createMockParams = (): SessionCreationParams => ({
        roomId: mockChannelId,
        hostId: mockHostId,
        gameTemplateId: mockGameId,
        participantsInitialState: mockParticipants,
    });

    beforeEach(async () => {
        // Setup mongoose query mocks
        queryMock = {
            exec: jest.fn().mockResolvedValue(mockGameData),
        };

        leanMock = jest.fn().mockReturnValue(queryMock);

        // Create mock implementations for game model
        gameModelMock = {
            findById: jest.fn().mockReturnValue({
                lean: leanMock,
            }),
        } as unknown as Model<Game>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                LiveSessionFactory,
                {
                    provide: getModelToken(Game.name),
                    useValue: gameModelMock,
                },
            ],
        }).compile();

        service = module.get<LiveSessionFactory>(LiveSessionFactory);

        // Mock logger to avoid console output during tests
        jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createLiveSession', () => {
        it('should return null if game template is not found', async () => {
            // Setup mock to return null for the game
            queryMock.exec.mockResolvedValueOnce(null);

            // Execute
            const result = await service.createLiveSession(createMockParams());

            // Verify
            expect(result).toBeNull();
            expect(gameModelMock.findById).toHaveBeenCalledWith(mockGameId);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('Game template not found'));
        });

        it('should return null if not enough spawn points for players', async () => {
            // Setup mock to return a game with only one spawn point
            const gameWithFewSpawnPoints = {
                ...mockGameData,
                items: [
                    { position: { row: 0, col: 0 }, type: ItemType.SpawnPoint },
                    { position: { row: 0, col: 1 }, type: ItemType.Potion },
                ],
            };

            queryMock.exec.mockResolvedValueOnce(gameWithFewSpawnPoints);

            // Execute
            const result = await service.createLiveSession(createMockParams());

            // Verify
            expect(result).toBeNull();
            expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('Not enough spawn points'));
        });

        it('should create a valid live session', async () => {
            // Reset mock to return default game data
            queryMock.exec.mockResolvedValueOnce(mockGameData);

            // Execute
            const result = await service.createLiveSession(createMockParams());

            // Verify
            expect(result).not.toBeNull();
            expect(result?.channelId).toBe(mockChannelId);
            expect(result?.hostId).toBe(mockHostId);
            expect(result?.participants).toHaveLength(2);
            expect(result?.worldMap.size).toBe(GameSize.Small);

            // Ensure spawn points were correctly assigned
            const playerSpawnPoints = result?.participants.map((p) => p.spawnPoint);
            expect(playerSpawnPoints?.length).toBe(2);

            // Validate that the first player is current turn player
            expect(result?.state.currentTurnPlayerId).toBe(mockPlayerId);

            // Validate that objects include spawn points used by players
            const objectsWithSpawnPoints = result?.worldMap.objects.filter((obj) => obj.type === ItemType.SpawnPoint);
            expect(objectsWithSpawnPoints?.length).toBe(playerSpawnPoints?.length);

            // Testing that maxAttributes is properly set
            expect(result?.participants[0].maxAttributes).toEqual(result?.participants[0].attributes);
        });

        it('should handle errors during session creation', async () => {
            // Setup mock to throw an error
            queryMock.exec.mockRejectedValueOnce(new Error('Database error'));

            // Execute
            const result = await service.createLiveSession(createMockParams());

            // Verify
            expect(result).toBeNull();
            expect(Logger.prototype.error).toHaveBeenCalledWith(expect.stringContaining('Error fetching game template'));
        });

        it('should set nextPlayerId to null for single player games', async () => {
            // Reset mock to return default game data
            queryMock.exec.mockResolvedValueOnce(mockGameData);

            // Create params with only one player
            const singlePlayerParams = {
                ...createMockParams(),
                participantsInitialState: [mockParticipants[0]],
            };

            // Execute
            const result = await service.createLiveSession(singlePlayerParams);

            // Verify
            expect(result).not.toBeNull();
            expect(result?.participants).toHaveLength(1);
            expect(result?.state.nextPlayerId).toBeNull();
        });

        it('should determine nextPlayerId correctly for multiplayer games', async () => {
            // Reset mock to return default game data
            queryMock.exec.mockResolvedValueOnce(mockGameData);

            // Execute
            const result = await service.createLiveSession(createMockParams());

            // Verify
            expect(result).not.toBeNull();
            expect(result?.state.nextPlayerId).toBe(mockHostId);
        });

        it('should handle missing game template data gracefully', async () => {
            // Setup mock to return game with missing properties
            const incompleteGameData = {
                _id: mockGameId,
                size: GameSize.Small,
                // Missing tiles and items - service should return null
            };

            queryMock.exec.mockResolvedValueOnce(incompleteGameData);

            // Execute
            const result = await service.createLiveSession(createMockParams());

            // Verify that the service gracefully handles missing data by returning null
            expect(result).toBeNull();
            expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('Not enough spawn points'));
        });

        it('should handle errors in fetchGameTemplate', async () => {
            // Setup mock to throw an error during findById
            const findByIdMock = gameModelMock.findById as jest.Mock;
            findByIdMock.mockImplementationOnce(() => {
                throw new Error('Model error');
            });

            // Execute
            const result = await service.createLiveSession(createMockParams());

            // Verify
            expect(result).toBeNull();
            expect(Logger.prototype.error).toHaveBeenCalledWith(expect.stringContaining('Error fetching game template'));
        });
    });

    // Tests for private method behavior via public API
    describe('fetchGameTemplate and extractValidSpawnPoints', () => {
        it('should properly extract only spawn points from items', async () => {
            queryMock.exec.mockResolvedValueOnce({
                ...mockGameData,
                items: [
                    { position: { row: 0, col: 0 }, type: ItemType.SpawnPoint },
                    { position: { row: 1, col: 1 }, type: ItemType.Potion },
                    { position: { row: 2, col: 2 }, type: ItemType.SpawnPoint },
                    { position: { row: OBSTACLE_POSITION, col: OBSTACLE_POSITION }, type: ItemType.Potion },
                ],
            });

            const result = await service.createLiveSession(createMockParams());

            // Verify that only spawn points were extracted
            expect(result).not.toBeNull();
            const spawnPointPositions = result?.participants.map((p) => p.spawnPoint);

            // Check each position corresponds to a spawn point
            spawnPointPositions?.forEach((point) => {
                const isSpawnPoint = [
                    { row: 0, col: 0 },
                    { row: 2, col: 2 },
                ].some((spawnPos) => spawnPos.row === point.row && spawnPos.col === point.col);
                expect(isSpawnPoint).toBe(true);
            });
        });
    });

    describe('initializeParticipants', () => {
        it('should assign unique spawn points to each participant', async () => {
            // Add multiple spawn points
            queryMock.exec.mockResolvedValueOnce({
                ...mockGameData,
                items: [
                    { position: { row: 0, col: 0 }, type: ItemType.SpawnPoint },
                    { position: { row: 1, col: 1 }, type: ItemType.SpawnPoint },
                    { position: { row: 2, col: 2 }, type: ItemType.SpawnPoint },
                ],
            });

            // Create params with multiple participants
            const threePlayerParams = {
                ...createMockParams(),
                participantsInitialState: [
                    ...mockParticipants,
                    {
                        id: 'player-3',
                        name: 'Player 3',
                        avatar: Avatar.RedPawn,
                        attributeModifier: Attribute.Speed,
                        attributes: {
                            [Attribute.Attack]: 7,
                            [Attribute.Defense]: 7,
                            [Attribute.Health]: 100,
                            [Attribute.Speed]: 7,
                        },
                    },
                ],
            };

            const result = await service.createLiveSession(threePlayerParams);

            // Verify each participant has a unique spawn point
            expect(result).not.toBeNull();
            expect(result?.participants).toHaveLength(MAX_PARTICIPANTS);

            const spawnPoints = result?.participants.map((p) => p.spawnPoint);
            const uniqueSpawnPoints = new Set(spawnPoints?.map((p) => `${p.row}-${p.col}`));

            expect(uniqueSpawnPoints.size).toBe(MAX_PARTICIPANTS);
        });
    });

    describe('determineNextPlayerId', () => {
        it('should handle partially abandoned players', async () => {
            // Mock game data
            queryMock.exec.mockResolvedValueOnce(mockGameData);

            // Create session first
            const initialResult = await service.createLiveSession(createMockParams());
            expect(initialResult).not.toBeNull();

            // Modify session to mark player2 as abandoned
            if (initialResult) {
                initialResult.participants[1].hasAbandoned = true;

                // Test next player determination via a custom session
                const customSession = {
                    ...initialResult,
                    state: {
                        ...initialResult.state,
                        currentTurnPlayerId: initialResult.participants[0].id,
                    },
                };

                // Since player 2 abandoned, the next player should be null
                const nextPlayerId = service['determineNextPlayerId'](customSession.participants, customSession.state.currentTurnPlayerId);
                expect(nextPlayerId).toBe(mockPlayerId);
            }
        });
    });
});
