import { Game } from '@app/modules/game/models/game.schema';
import { GAME_SESSION_CONSTANTS } from '@app/modules/live-session/constants/game-session.constants';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { ParticipantInitialState } from '@app/modules/live-session/models/participant.model';
import { SessionCreationParams } from '@app/modules/live-session/models/session.model';
import { WorldObject } from '@app/modules/live-session/models/world-map.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { Logger } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Model, Query } from 'mongoose';
import { LiveSessionFactory } from './live-session-factory.service';

describe('LiveSessionFactory', () => {
    let service: LiveSessionFactory;
    let gameModel: Model<Game>;
    let logger: jest.Mocked<Logger>;

    const mockSpawnPoints: GridCoordinate[] = [
        { row: 0, col: 0 },
        { row: 0, col: 5 },
        { row: 5, col: 0 },
        { row: 5, col: 5 },
    ];

    const mockGameTemplate = {
        size: GameSize.Medium,
        tiles: [
            [{ type: 'grass' }, { type: 'grass' }],
            [{ type: 'grass' }, { type: 'grass' }],
        ],
        items: [
            { type: ItemType.SpawnPoint, position: mockSpawnPoints[0] },
            { type: ItemType.SpawnPoint, position: mockSpawnPoints[1] },
            { type: ItemType.SpawnPoint, position: mockSpawnPoints[2] },
            { type: ItemType.SpawnPoint, position: mockSpawnPoints[3] },
        ] as WorldObject[],
    };

    const mockParticipants: ParticipantInitialState[] = [
        {
            id: 'player1',
            name: 'Player 1',
            avatar: Avatar.BlueArcher,
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
                [Attribute.Speed]: 5,
            },
        },
        {
            id: 'player2',
            name: 'Player 2',
            avatar: Avatar.RedWarrior,
            attributeModifier: Attribute.Defense,
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
                [Attribute.Speed]: 5,
            },
        },
    ];

    const mockCreationParams: SessionCreationParams = {
        gameTemplateId: 'template-1',
        roomId: 'room-1',
        hostId: 'player1',
        participantsInitialState: mockParticipants,
    };

    beforeEach(async () => {
        const gameModelMock = {
            findById: jest.fn().mockReturnValue({
                lean: jest.fn().mockReturnThis(),
                exec: jest.fn().mockResolvedValue(mockGameTemplate),
            }) as unknown as (id: string) => Query<Game | null, Game>,
        };

        const loggerMock = {
            debug: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                LiveSessionFactory,
                {
                    provide: getModelToken(Game.name),
                    useValue: gameModelMock,
                },
                {
                    provide: 'logger',
                    useFactory: () => loggerMock,
                },
            ],
        }).compile();

        service = module.get<LiveSessionFactory>(LiveSessionFactory);
        gameModel = module.get(getModelToken(Game.name));
        logger = module.get('logger');

        // Setup default mock implementations
        (gameModel.findById as jest.Mock).mockReturnValue({
            lean: jest.fn().mockReturnThis(),
            exec: jest.fn().mockResolvedValue(mockGameTemplate),
        });
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createLiveSession', () => {
        it('should create a live session successfully', async () => {
            const session = await service.createLiveSession(mockCreationParams);

            expect(session).toBeDefined();
            expect(session?.channelId).toBe(mockCreationParams.roomId);
            expect(session?.hostId).toBe(mockCreationParams.hostId);
            expect(session?.participants).toHaveLength(mockParticipants.length);
            expect(logger.log).toHaveBeenCalledWith(`Created new LiveSession with channelId: ${mockCreationParams.roomId}`);
        });

        it('should return null when game template is not found', async () => {
            (gameModel.findById as jest.Mock).mockReturnValue({
                lean: jest.fn().mockReturnThis(),
                exec: jest.fn().mockResolvedValue(null),
            });

            const session = await service.createLiveSession(mockCreationParams);

            expect(session).toBeNull();
            expect(logger.warn).toHaveBeenCalledWith(`Game template not found: ${mockCreationParams.gameTemplateId}`);
        });

        it('should return null when not enough spawn points', async () => {
            const templateWithFewSpawns = {
                ...mockGameTemplate,
                items: [{ type: ItemType.SpawnPoint, position: mockSpawnPoints[0] }],
            };

            (gameModel.findById as jest.Mock).mockReturnValue({
                lean: jest.fn().mockReturnThis(),
                exec: jest.fn().mockResolvedValue(templateWithFewSpawns),
            });

            const session = await service.createLiveSession(mockCreationParams);

            expect(session).toBeNull();
            expect(logger.warn).toHaveBeenCalledWith(`Not enough spawn points (1) for requested players (${mockParticipants.length})`);
        });

        it('should handle database errors', async () => {
            const error = new Error('Database error');
            (gameModel.findById as jest.Mock).mockReturnValue({
                lean: jest.fn().mockReturnThis(),
                exec: jest.fn().mockRejectedValue(error),
            });

            const session = await service.createLiveSession(mockCreationParams);

            expect(session).toBeNull();
            expect(logger.error).toHaveBeenCalledWith(`Failed to create live session: ${error.message}`);
        });

        it('should initialize participants with correct attributes', async () => {
            const session = await service.createLiveSession(mockCreationParams);

            expect(session?.participants[0]).toEqual(
                expect.objectContaining({
                    id: mockParticipants[0].id,
                    name: mockParticipants[0].name,
                    avatar: mockParticipants[0].avatar,
                    attributeModifier: mockParticipants[0].attributeModifier,
                    attributes: mockParticipants[0].attributes,
                    maxAttributes: mockParticipants[0].attributes,
                    combatsWon: GAME_SESSION_CONSTANTS.initialCombatsWon,
                    hasAbandoned: false,
                }),
            );
        });

        it('should set up correct initial game state', async () => {
            const session = await service.createLiveSession(mockCreationParams);

            expect(session?.state).toEqual({
                currentTurnPlayerId: mockParticipants[0].id,
                nextPlayerId: mockParticipants[1].id,
                turnTimeRemaining: GAME_SESSION_CONSTANTS.defaultTurnTimeSeconds,
                activeParticipantCount: mockParticipants.length,
            });
        });

        it('should handle empty participants list', async () => {
            const emptyParams = {
                ...mockCreationParams,
                participantsInitialState: [],
            };

            const session = await service.createLiveSession(emptyParams);

            expect(session).toBeDefined();
            expect(session?.participants).toHaveLength(0);
            expect(session?.state.nextPlayerId).toBeNull();
        });

        it('should assign unique spawn points to each participant', async () => {
            const session = await service.createLiveSession(mockCreationParams);

            const spawnPoints = session?.participants.map((p) => p.spawnPoint);
            const uniqueSpawnPoints = new Set(spawnPoints?.map((p) => `${p.row},${p.col}`));
            expect(uniqueSpawnPoints.size).toBe(mockParticipants.length);
        });

        it('should handle abandoned players when determining next player', async () => {
            const paramsWithAbandonedPlayer = {
                ...mockCreationParams,
                participantsInitialState: [
                    ...mockParticipants,
                    {
                        ...mockParticipants[0],
                        id: 'player3',
                        hasAbandoned: true,
                    },
                ],
            };

            const session = await service.createLiveSession(paramsWithAbandonedPlayer);

            expect(session?.state.nextPlayerId).toBe(mockParticipants[1].id);
        });
    });
});
