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
import { GameTemplateService } from '../../../game/services/game-template.service';
import { SessionRegistryService } from './session-registry.service';

describe('LiveSessionFactory', () => {
    let service: LiveSessionFactory;
    let gameModelMock: Model<Game>;
    let loggerSpy: jest.SpyInstance;
    let queryMock;
    let leanMock;
    let gameTemplateServiceMock: jest.Mocked<GameTemplateService>;
    let sessionRegistryMock: jest.Mocked<SessionRegistryService>;

    // Test constants
    const mockGameId = 'test-game-id';
    const mockChannelId = 'test-channel';
    const mockHostId = 'host-1';
    const mockPlayerId = 'player-1';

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
        loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());

        gameTemplateServiceMock = {
            getGameTemplate: jest.fn().mockResolvedValue({
                id: 'test-template',
                name: 'Test Game',
                description: 'Test Description',
                mode: 'classic',
                size: 'small',
                tiles: [],
                items: [],
            }),
        } as unknown as jest.Mocked<GameTemplateService>;

        sessionRegistryMock = {
            registerSession: jest.fn(),
            getSession: jest.fn(),
            deleteSession: jest.fn(),
            sessionExists: jest.fn(),
            getAllSessions: jest.fn(),
        } as unknown as jest.Mocked<SessionRegistryService>;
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
            expect(loggerSpy).toHaveBeenCalled();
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
            expect(loggerSpy).toHaveBeenCalled();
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
        });

        it('should handle errors during session creation', async () => {
            // Setup mock to throw an error
            queryMock.exec.mockRejectedValueOnce(new Error('Database error'));

            // Execute
            const result = await service.createLiveSession(createMockParams());

            // Verify
            expect(result).toBeNull();
            expect(jest.spyOn(Logger.prototype, 'error')).toHaveBeenCalled();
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
            // Setup mock to return game without required properties
            const incompleteGameData = {
                _id: mockGameId,
                size: GameSize.Small,
            };

            queryMock.exec.mockResolvedValueOnce(incompleteGameData);

            // Execute
            const result = await service.createLiveSession(createMockParams());

            // Verify
            expect(result).not.toBeNull();
            expect(result?.worldMap.terrain).toEqual([]);
            expect(result?.worldMap.objects).toEqual([]);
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
            expect(jest.spyOn(Logger.prototype, 'error')).toHaveBeenCalled();
        });

        it('should handle no participants scenario', async () => {
            // Reset mock to return default game data
            queryMock.exec.mockResolvedValueOnce(mockGameData);

            // Create params with no participants
            const noPlayersParams = {
                ...createMockParams(),
                participantsInitialState: [],
            };

            // Execute
            const result = await service.createLiveSession(noPlayersParams);

            // Verify
            expect(result).not.toBeNull();
            expect(result?.participants).toHaveLength(0);
            expect(result?.state.activeParticipantCount).toBe(0);
        });

        it('should handle current player not found in determineNextPlayerId', async () => {
            // Reset mock to return default game data
            queryMock.exec.mockResolvedValueOnce(mockGameData);

            // Create params with an unknown player ID
            const unknownPlayerParams = {
                ...createMockParams(),
                participantsInitialState: [
                    {
                        ...mockParticipants[0],
                        id: 'unknown-id', // This will be first player but doesn't match existing IDs
                    },
                    mockParticipants[1],
                ],
            };

            // Execute
            const result = await service.createLiveSession(unknownPlayerParams);

            // Verify
            expect(result).not.toBeNull();
            expect(result?.state.currentTurnPlayerId).toBe('unknown-id');
            expect(result?.state.nextPlayerId).toBe(mockHostId);
        });

        it('should handle all abandoned players scenario', async () => {
            // Reset mock to return default game data
            queryMock.exec.mockResolvedValueOnce(mockGameData);

            // Save original method for later restoration
            const originalMethod = LiveSessionFactory.prototype['determineNextPlayerId'];

            // Replace with mock implementation
            LiveSessionFactory.prototype['determineNextPlayerId'] = jest.fn().mockReturnValueOnce(null);

            const result = await service.createLiveSession(createMockParams());

            // Restore original method
            LiveSessionFactory.prototype['determineNextPlayerId'] = originalMethod;

            // Verify
            expect(result).not.toBeNull();
            expect(result?.state.nextPlayerId).toBeNull();
        });
    });
});
