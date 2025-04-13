import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
import { TerrainTile, WorldMap, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { AccessCodeService } from '@app/modules/live-session/services/access-code/access-code.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionFactory } from '@app/modules/live-session/services/live-session-factory/live-session-factory.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { TimerService } from '@app/modules/live-session/services/timer/timer.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { SessionTransitionService } from './session-transition.service';

describe('SessionTransitionService', () => {
    let service: SessionTransitionService;
    let sessionRegistry: SessionRegistryService;
    let accessCodeService: AccessCodeService;
    let liveSessionFactory: LiveSessionFactory;
    let liveSessionOrchestrator: LiveSessionOrchestrator;
    let timerService: TimerService;
    let eventBus: EventBusService;
    let mockServer: Server;

    const mockChannelId = 'test-channel-id';
    const mockGameId = 'test-game-id';
    const mockHostId = 'host-id';

    // Create fully typed complete participants
    const mockPlayer1: CompleteLobbyParticipant = {
        id: 'player1',
        name: 'Player 1',
        avatar: Avatar.BlueArcher,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
            [Attribute.Health]: 100,
            [Attribute.Speed]: 7,
        },
    };

    const mockPlayer2: CompleteLobbyParticipant = {
        id: 'player2',
        name: 'Player 2',
        avatar: Avatar.RedWarrior,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 8,
            [Attribute.Defense]: 7,
            [Attribute.Health]: 100,
            [Attribute.Speed]: 5,
        },
    };

    const mockLobby: GameLobby = {
        channelId: mockChannelId,
        gameTemplateId: mockGameId,
        hostId: mockHostId,
        maxPlayers: 4,
        isInLiveMode: false,
        players: [mockPlayer1, mockPlayer2],
    };

    // Create SessionParticipant objects with required properties
    const mockParticipants: SessionParticipant[] = [
        {
            id: mockPlayer1.id,
            name: mockPlayer1.name,
            avatar: mockPlayer1.avatar,
            attributeModifier: mockPlayer1.attributeModifier,
            attributes: mockPlayer1.attributes,
            maxAttributes: mockPlayer1.attributes,
            spawnPoint: { row: 0, col: 0 } as GridCoordinate,
            position: { row: 0, col: 0 } as GridCoordinate,
            combatsWon: 0,
            hasAbandoned: false,
            actionsPerRound: 2,
            inventory: [],
        },
        {
            id: mockPlayer2.id,
            name: mockPlayer2.name,
            avatar: mockPlayer2.avatar,
            attributeModifier: mockPlayer2.attributeModifier,
            attributes: mockPlayer2.attributes,
            maxAttributes: mockPlayer2.attributes,
            spawnPoint: { row: 0, col: 0 } as GridCoordinate,
            position: { row: 0, col: 0 } as GridCoordinate,
            combatsWon: 0,
            hasAbandoned: false,
            actionsPerRound: 2,
            inventory: [],
        },
    ];

    // Create a mock WorldMap with required properties
    const mockWorldMap: WorldMap = {
        size: GameSize.Small,
        terrain: [[{ position: { row: 0, col: 0 } as GridCoordinate, type: TileType.Grass } as TerrainTile]],
        objects: [{ position: { row: 1, col: 1 } as GridCoordinate, type: ItemType.Potion } as WorldObject],
    };

    // Define session state with required properties
    const mockSessionState: SessionState = {
        currentTurnPlayerId: 'player1',
        nextPlayerId: 'player2',
        turnTimeRemaining: 30,
        activeParticipantCount: 2,
        debugModeEnabled: false,
    };

    const mockLiveSession: LiveSession = {
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: mockHostId,
        config: {
            size: GameSize.Small,
            numberOfPlayers: 2,
        },
        state: mockSessionState,
        participants: mockParticipants,
        worldMap: mockWorldMap,
    };

    beforeEach(async () => {
        mockServer = {
            in: jest.fn().mockReturnThis(),
            fetchSockets: jest.fn().mockResolvedValue([{ id: 'player1' }, { id: 'player2' }]),
        } as unknown as Server;

        // Mock Logger to avoid console output during tests
        jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(jest.fn());

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SessionTransitionService,
                {
                    provide: SessionRegistryService,
                    useValue: {
                        getSession: jest.fn(),
                        deleteSession: jest.fn(),
                    },
                },
                {
                    provide: AccessCodeService,
                    useValue: {
                        releaseCode: jest.fn(),
                    },
                },
                {
                    provide: LiveSessionFactory,
                    useValue: {
                        createLiveSession: jest.fn(),
                    },
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        addSession: jest.fn(),
                        removeSession: jest.fn(),
                    },
                },
                {
                    provide: TimerService,
                    useValue: {
                        startTimer: jest.fn(),
                    },
                },
                {
                    provide: EventBusService,
                    useValue: {
                        emit: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = module.get<SessionTransitionService>(SessionTransitionService);
        sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
        accessCodeService = module.get<AccessCodeService>(AccessCodeService);
        liveSessionFactory = module.get<LiveSessionFactory>(LiveSessionFactory);
        liveSessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
        timerService = module.get<TimerService>(TimerService);
        eventBus = module.get<EventBusService>(EventBusService);
    });

    describe('transitionToLiveSession', () => {
        it('should return false if lobby does not exist', async () => {
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(undefined);

            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(false);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should return false if not enough complete players', async () => {
            const incompletePlayersLobby = {
                ...mockLobby,
                players: [mockPlayer1],
            };
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(incompletePlayersLobby);

            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(false);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should return false if live session creation fails', async () => {
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(liveSessionFactory, 'createLiveSession').mockResolvedValue(null);

            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(false);
            expect(liveSessionFactory.createLiveSession).toHaveBeenCalled();
        });

        it('should return false if session registration fails', async () => {
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(liveSessionFactory, 'createLiveSession').mockResolvedValue(mockLiveSession);
            jest.spyOn(liveSessionOrchestrator, 'addSession').mockReturnValue(false);

            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(false);
            expect(liveSessionOrchestrator.addSession).toHaveBeenCalledWith(mockLiveSession);
        });

        it('should return success when transition completes successfully', async () => {
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(liveSessionFactory, 'createLiveSession').mockResolvedValue(mockLiveSession);
            jest.spyOn(liveSessionOrchestrator, 'addSession').mockReturnValue(true);
            jest.spyOn(timerService, 'startTimer').mockReturnValue(true);
            jest.spyOn(eventBus, 'emit').mockReturnValue();

            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(true);
            expect(result.initResponse).toBeDefined();
            expect(liveSessionFactory.createLiveSession).toHaveBeenCalled();
            expect(liveSessionOrchestrator.addSession).toHaveBeenCalledWith(mockLiveSession);
            expect(timerService.startTimer).toHaveBeenCalledWith(mockChannelId);
            expect(eventBus.emit).toHaveBeenCalled();
        });
    });

    describe('cleanupAfterGameEnd', () => {
        it('should clean up session resources', async () => {
            jest.spyOn(sessionRegistry, 'deleteSession').mockReturnValue(true);
            jest.spyOn(liveSessionOrchestrator, 'removeSession').mockReturnValue(true);
            jest.spyOn(accessCodeService, 'releaseCode').mockReturnValue(true);

            const result = await service.cleanupAfterGameEnd(mockChannelId);

            expect(result).toBe(true);
            expect(sessionRegistry.deleteSession).toHaveBeenCalledWith(mockChannelId);
            expect(liveSessionOrchestrator.removeSession).toHaveBeenCalledWith(mockChannelId);
            expect(accessCodeService.releaseCode).toHaveBeenCalledWith(mockChannelId);
        });

        it('should return false if cleanup fails', async () => {
            jest.spyOn(sessionRegistry, 'deleteSession').mockImplementation(() => {
                throw new Error('Test error');
            });

            const result = await service.cleanupAfterGameEnd(mockChannelId);

            expect(result).toBe(false);
        });
    });

    describe('getSessionDto', () => {
        it('should map session to LiveSessionDto', () => {
            const result = service.getSessionDto(mockLiveSession);

            expect(result).toBeDefined();
            expect(result.channelId).toBe(mockChannelId);
            expect(result.hostId).toBe(mockHostId);
            expect(result.config).toBeDefined();
            expect(result.state).toBeDefined();
            expect(result.participants).toHaveLength(mockParticipants.length);
            expect(result.worldMap).toBeDefined();
        });

        it('should handle session with no currentTurnPlayerId defined', () => {
            const sessionWithoutCurrentTurnId = {
                ...mockLiveSession,
                state: { ...mockLiveSession.state, currentTurnPlayerId: null }
            };

            const result = service.getSessionDto(sessionWithoutCurrentTurnId);
            
            expect(result).toBeDefined();
            expect(result.state.currentTurnPlayerId).toBe(mockParticipants[0].id);
        });

        it('should handle session with no participants', () => {
            const sessionWithoutParticipants = {
                ...mockLiveSession,
                participants: []
            };

            const result = service.getSessionDto(sessionWithoutParticipants);
            
            expect(result).toBeDefined();
            expect(result.participants).toEqual([]);
        });

        it('should handle session with no currentTurnPlayerId and no participants', () => {
            const sessionWithNoData = {
                ...mockLiveSession,
                state: { ...mockLiveSession.state, currentTurnPlayerId: null },
                participants: []
            };

            const result = service.getSessionDto(sessionWithNoData);
            
            expect(result).toBeDefined();
            expect(result.state.currentTurnPlayerId).toBe('');
            expect(result.participants).toEqual([]);
        });
        
        it('should handle participant with abandoned status', () => {
            const sessionWithAbandonedPlayer = {
                ...mockLiveSession,
                participants: [
                    { ...mockParticipants[0], hasAbandoned: true },
                    mockParticipants[1]
                ]
            };

            const result = service.getSessionDto(sessionWithAbandonedPlayer);
            
            expect(result).toBeDefined();
            expect(result.participants[0].hasAbandoned).toBe(true);
            expect(result.state.activeParticipantCount).toBe(1);
        });
    });

    describe('private methods', () => {
        describe('executeTransition', () => {
            it('should catch and handle errors during transition', async () => {
                // Access the private method using 'any' type casting
                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
                jest.spyOn(liveSessionFactory, 'createLiveSession').mockRejectedValue(new Error('Test error'));

                const result = await service.transitionToLiveSession(mockServer, mockChannelId);

                expect(result.success).toBe(false);
            });
        });
        
        describe('executeCleanup', () => {
            it('should catch and handle errors during cleanup', async () => {
                // Mock one of the services to throw an error
                jest.spyOn(accessCodeService, 'releaseCode').mockImplementation(() => {
                    throw new Error('Release code error');
                });

                const result = await service.cleanupAfterGameEnd(mockChannelId);

                expect(result).toBe(false);
            });
        });

        describe('verifyRoomConnections', () => {
            it('should handle errors when fetching sockets', async () => {
                // Setup to access the private method and inject socket error
                const mockServerWithError = {
                    in: jest.fn().mockReturnThis(),
                    fetchSockets: jest.fn().mockRejectedValue(new Error('Socket fetch error'))
                } as unknown as Server;

                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
                jest.spyOn(liveSessionFactory, 'createLiveSession').mockResolvedValue(mockLiveSession);
                jest.spyOn(liveSessionOrchestrator, 'addSession').mockReturnValue(true);

                const result = await service.transitionToLiveSession(mockServerWithError, mockChannelId);

                expect(result.success).toBe(false);
            });
        });
    });
});
