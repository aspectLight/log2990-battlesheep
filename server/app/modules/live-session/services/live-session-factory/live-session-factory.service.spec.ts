/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { Game } from '@app/modules/game/models/game.schema';
import { GAME_SESSION_CONSTANTS } from '@app/modules/live-session/constants/game-session.constants';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionCreationParams } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Model } from 'mongoose';
import { LiveSessionFactory } from './live-session-factory.service';

describe('LiveSessionFactory', () => {
    let service: LiveSessionFactory;
    let gameModel: jest.Mocked<Model<Game>>;
    let originalRandom: () => number;

    const mockGameId = 'game-123';
    const mockHostId = 'host-456';
    const mockRoomId = 'room-789';
    const mockParticipantId1 = 'player-1';
    const mockParticipantId2 = 'player-2';

    const mockAttributes = {
        [Attribute.Health]: 10,
        [Attribute.Speed]: 10,
        [Attribute.Attack]: 10,
        [Attribute.Defense]: 10,
    };

    const mockSpawnPoint1: GridCoordinate = { row: 1, col: 1 };
    const mockSpawnPoint2: GridCoordinate = { row: 2, col: 2 };

    const mockCreationParams: SessionCreationParams = {
        roomId: mockRoomId,
        gameTemplateId: mockGameId,
        hostId: mockHostId,
        participantsInitialState: [
            {
                id: mockParticipantId1,
                name: 'Player One',
                avatar: Avatar.BlueArcher,
                attributeModifier: Attribute.Attack,
                attributes: mockAttributes,
            },
            {
                id: mockParticipantId2,
                name: 'Player Two',
                avatar: Avatar.RedWarrior,
                attributeModifier: Attribute.Defense,
                attributes: mockAttributes,
            },
        ],
    };

    const mockGame = {
        _id: mockGameId,
        size: GameSize.Small,
        tiles: [{ position: { row: 0, col: 0 }, type: 0 }],
        items: [
            { position: mockSpawnPoint1, type: ItemType.SpawnPoint },
            { position: mockSpawnPoint2, type: ItemType.SpawnPoint },
            { position: { row: 3, col: 3 }, type: ItemType.FlyingBoots },
        ],
    };

    beforeEach(async () => {
        // Save original Math.random before any mocking
        originalRandom = Math.random;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                LiveSessionFactory,
                {
                    provide: getModelToken(Game.name),
                    useValue: {
                        findById: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = module.get<LiveSessionFactory>(LiveSessionFactory);
        gameModel = module.get(getModelToken(Game.name));
    });

    afterEach(() => {
        jest.clearAllMocks();
        // Restore Math.random after each test to prevent issues between tests
        Math.random = originalRandom;
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createLiveSession', () => {
        beforeEach(() => {
            // Set up mock for all tests in this describe block
            const mockExec = jest.fn().mockResolvedValue(mockGame);
            (gameModel.findById as jest.Mock).mockReturnValue({
                lean: jest.fn().mockReturnThis(),
                exec: mockExec,
            });
        });

        it('should create a live session successfully', async () => {
            // Mock Math.random to have predictable results for spawnPoint assignment
            Math.random = jest.fn().mockReturnValue(0);

            const result = await service.createLiveSession(mockCreationParams);

            expect(result).not.toBeNull();
            expect(result?.channelId).toEqual(mockRoomId);
            expect(result?.hostId).toEqual(mockHostId);
            expect(result?.participants).toHaveLength(2);
            expect(result?.participants[0].id).toEqual(mockParticipantId1);
            expect(result?.participants[1].id).toEqual(mockParticipantId2);
            expect(result?.state.currentTurnPlayerId).toEqual(mockParticipantId1);
            expect(result?.state.nextPlayerId).toEqual(mockParticipantId2);
            expect(result?.state.turnTimeRemaining).toEqual(GAME_SESSION_CONSTANTS.defaultTurnTimeSeconds);
            expect(result?.state.activeParticipantCount).toEqual(2);
            expect(result?.state.debugModeEnabled).toBeFalsy();

            expect(gameModel.findById).toHaveBeenCalledWith(mockGameId);
        });

        it('should return null when game template cannot be fetched', async () => {
            const mockExec = jest.fn().mockResolvedValue(null);
            (gameModel.findById as jest.Mock).mockReturnValue({
                lean: jest.fn().mockReturnThis(),
                exec: mockExec,
            });

            const result = await service.createLiveSession(mockCreationParams);

            expect(result).toBeNull();
            expect(gameModel.findById).toHaveBeenCalledWith(mockGameId);
        });

        it('should return null when not enough spawn points', async () => {
            const gameWithInsufficientSpawnPoints = {
                ...mockGame,
                items: [{ position: mockSpawnPoint1, type: ItemType.SpawnPoint }],
            };

            const mockExec = jest.fn().mockResolvedValue(gameWithInsufficientSpawnPoints);
            (gameModel.findById as jest.Mock).mockReturnValue({
                lean: jest.fn().mockReturnThis(),
                exec: mockExec,
            });

            const result = await service.createLiveSession(mockCreationParams);

            expect(result).toBeNull();
        });

        it('should return null when database error occurs', async () => {
            const mockExec = jest.fn().mockRejectedValue(new Error('Database error'));
            (gameModel.findById as jest.Mock).mockReturnValue({
                lean: jest.fn().mockReturnThis(),
                exec: mockExec,
            });

            const result = await service.createLiveSession(mockCreationParams);

            expect(result).toBeNull();
        });

        it('should handle correctly when only one player (nextPlayerId should be null)', async () => {
            const singlePlayerParams = {
                ...mockCreationParams,
                participantsInitialState: [mockCreationParams.participantsInitialState[0]],
            };

            const result = await service.createLiveSession(singlePlayerParams);

            expect(result).not.toBeNull();
            expect(result?.participants).toHaveLength(1);
            expect(result?.state.nextPlayerId).toBeNull();
        });

        it('should handle correctly when a player has abandoned the game (should skip to next non-abandoned player)', async () => {
            // Mock Math.random for predictable spawn point assignment
            Math.random = jest.fn().mockReturnValue(0);

            // First create normal session
            const result = await service.createLiveSession(mockCreationParams);
            expect(result).not.toBeNull();

            // Then mark second player as abandoned
            result!.participants[1].hasAbandoned = true;

            // Access the private method using type assertion
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const nextPlayerId = (service as any).determineNextPlayerId(result!.participants, mockParticipantId1);

            // With only 2 players and player 2 abandoned, there should be no next player
            expect(nextPlayerId).toBeNull();
        });

        it('should handle when current player is not found (should default to first player)', async () => {
            // Mock Math.random for predictable spawn point assignment
            Math.random = jest.fn().mockReturnValue(0);

            const result = await service.createLiveSession(mockCreationParams);
            expect(result).not.toBeNull();

            // Access the private method using type assertion
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const nextPlayerId = (service as any).determineNextPlayerId(result!.participants, 'non-existent-player-id');

            expect(nextPlayerId).toEqual(mockParticipantId1);
        });

        it('should handle when game has empty tiles and items arrays', async () => {
            const gameWithEmptyArrays = {
                _id: mockGameId,
                size: GameSize.Small,
                tiles: [],
                items: [],
            };

            const mockExec = jest.fn().mockResolvedValue(gameWithEmptyArrays);
            (gameModel.findById as jest.Mock).mockReturnValue({
                lean: jest.fn().mockReturnThis(),
                exec: mockExec,
            });

            // This will fail because there are no spawn points
            const result = await service.createLiveSession(mockCreationParams);

            expect(result).toBeNull();
        });

        it('should initialize participants with correct properties', async () => {
            // Mock Math.random for predictable spawn point assignment
            Math.random = jest.fn().mockReturnValue(0);

            const result = await service.createLiveSession(mockCreationParams);

            expect(result).not.toBeNull();
            expect(result?.participants[0]).toEqual({
                id: mockParticipantId1,
                name: 'Player One',
                avatar: Avatar.BlueArcher,
                attributeModifier: Attribute.Attack,
                attributes: mockAttributes,
                maxAttributes: mockAttributes,
                spawnPoint: mockSpawnPoint1,
                position: mockSpawnPoint1,
                hasAbandoned: false,
                combatsWon: 0,
                actionsPerRound: 1,
                inventory: [],
            });
        });

        it('should handle initializing empty participants array', async () => {
            // Access the private method using type assertion
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).createParticipantsWithSpawns({
                initialStates: [],
                availableSpawnPoints: [],
            });
            expect(result.participants).toEqual([]);
            expect(result.usedSpawnPoints).toEqual([]);
        });
    });

    describe('admin/test', () => {
        it('should perform a smoke test of the service', async () => {
            // Setup mock for this specific test
            const mockExec = jest.fn().mockResolvedValue(mockGame);
            (gameModel.findById as jest.Mock).mockReturnValue({
                lean: jest.fn().mockReturnThis(),
                exec: mockExec,
            });

            // Mock Math.random for predictable spawn point assignment
            Math.random = jest.fn().mockReturnValue(0);

            const result = await service.createLiveSession(mockCreationParams);

            expect(result).toBeDefined();
            expect(result?.channelId).toEqual(mockRoomId);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(result?.worldMap.objects).toHaveLength(3); // 2 spawn points + 1 gate
        });
    });

    describe('refactored functions', () => {
        it('should replace Bone items with random types when available', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const filteredItems = [
                { position: { row: 1, col: 1 }, type: ItemType.Random },
                { position: { row: 2, col: 2 }, type: ItemType.FlyingBoots },
            ];
            const availableItemTypes = [ItemType.Potion, ItemType.WaterSword];

            // Mock Math.random for predictable results
            Math.random = jest.fn().mockReturnValue(0);

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).replaceBonesWithRandomItems(filteredItems, availableItemTypes);

            expect(result).toHaveLength(2);
            expect(result[0].type).toEqual(ItemType.Potion);
            expect(result[1].type).toEqual(ItemType.FlyingBoots);
        });

        it('should not replace Bone items when no item types are available', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const filteredItems = [
                { position: { row: 1, col: 1 }, type: ItemType.Random },
                { position: { row: 2, col: 2 }, type: ItemType.FlyingBoots },
            ];
            const availableItemTypes: ItemType[] = [];

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).replaceBonesWithRandomItems(filteredItems, availableItemTypes);

            expect(result).toHaveLength(2);
            expect(result[0].type).toEqual(ItemType.Random); // Should remain Bone
            expect(result[1].type).toEqual(ItemType.FlyingBoots);
        });

        it('should correctly count occurrences of each item type', () => {
            const items = [
                { position: { row: 1, col: 1 }, type: ItemType.Potion },
                { position: { row: 2, col: 2 }, type: ItemType.FlyingBoots },
                { position: { row: 3, col: 3 }, type: ItemType.Potion },
                { position: { row: 4, col: 4 }, type: ItemType.IceShield },
            ];

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).countItemTypeOccurrences(items);

            expect(result.get(ItemType.Potion)).toEqual(2);
            expect(result.get(ItemType.FlyingBoots)).toEqual(1);
            expect(result.get(ItemType.IceShield)).toEqual(1);
        });

        it('should return null from determineNextPlayerId when no valid next player is found', () => {
            // Create a more complex scenario where the loop runs through all participants
            // but can't find any eligible next player (they've all abandoned)
            const participants = [
                { id: 'player1', hasAbandoned: false }, // current player
                { id: 'player2', hasAbandoned: true },
                { id: 'player3', hasAbandoned: true },
                { id: 'player4', hasAbandoned: true },
            ];

            // Mock the loop to ensure it completes without finding a valid player
            // We'll spy on the internal filter method to verify our test setup
            const filterSpy = jest.spyOn(Array.prototype, 'filter');

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).determineNextPlayerId(participants, 'player1');

            // The filter should have been called to check active player count
            expect(filterSpy).toHaveBeenCalled();

            // Since all other players have abandoned, there should be no next player
            expect(result).toBeNull();

            // Clean up the spy
            filterSpy.mockRestore();
        });

        it('should return null from determineNextPlayerId when all players have abandoned', () => {
            // For this edge case, we need to hit the very last 'return null' line
            // Create a situation where:
            // 1. There are multiple participants
            // 2. The current player exists
            // 3. We end up going through the entire for loop without finding a non-abandoned player
            // This edge case is unusual because we check activePlayerCount first, but we can force it

            // Create a special participant array with a specific structure
            const participants = [
                { id: 'player1', hasAbandoned: true },
                { id: 'player2', hasAbandoned: true },
                { id: 'player3', hasAbandoned: true },
            ];

            // We'll use a modified version of the service with a mocked filter method
            // to bypass the activePlayerCount check
            const serviceClone = { ...service };

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (serviceClone as any).determineNextPlayerId = (service as any).determineNextPlayerId;

            // Spy on Array.prototype.filter to make it return a value > 1 for activePlayerCount
            // but make sure all players are abandoned in the loop check
            const filterSpy = jest.spyOn(Array.prototype, 'filter');
            filterSpy.mockImplementationOnce(() => {
                // First call is for activePlayerCount check - return 2 to bypass early return
                return [1, 2];
            });

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (serviceClone as any).determineNextPlayerId(participants, 'player1');

            // This should hit the final return null after the for loop
            expect(result).toBeNull();

            // Clean up
            filterSpy.mockRestore();
        });
    });
});
