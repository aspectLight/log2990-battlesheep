import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { LiveSessionFactory } from './live-session-factory.service';
import { PlayerMovementFacadeService } from './player-movement-facade.service';
import { SessionDependencies } from './session-dependencies.service';
import { SessionTransitionService } from './session-transition.service';
import { TimerService } from './timer.service';

// Minimal test file focused on basic coverage
describe('SessionTransitionService', () => {
    let service: SessionTransitionService;

    // Define the mock functions with proper types
    const deleteSessionMock = jest.fn().mockReturnValue(true);
    const getSessionMock = jest.fn();
    const releaseCodeMock = jest.fn().mockReturnValue(true);
    const removeSessionMock = jest.fn().mockReturnValue(true);
    const addSessionMock = jest.fn().mockReturnValue(true);
    const createLiveSessionMock = jest.fn();
    const calculatePossibleMovesMock = jest.fn();
    const startTimerMock = jest.fn().mockReturnValue(true);

    const mockChannelId = 'test-channel-id';
    const mockServer = {
        in: jest.fn().mockReturnThis(),
        fetchSockets: jest.fn().mockResolvedValue([{ id: 'player1' }, { id: 'player2' }]),
    } as unknown as Server;

    // Mock a lobby with two complete players
    const mockLobby = {
        channelId: mockChannelId,
        gameTemplateId: 'test-game-id',
        hostId: 'host-id',
        maxPlayers: 4,
        players: [
            {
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
            },
            {
                id: 'player2',
                name: 'Player 2',
                avatar: Avatar.RedWarrior,
                attributeModifier: Attribute.Defense,
                attributes: {
                    [Attribute.Attack]: 8,
                    [Attribute.Defense]: 7,
                    [Attribute.Health]: 100,
                    [Attribute.Speed]: 5,
                },
            },
        ] as CompleteLobbyParticipant[],
    };

    // Mock a live session that would be returned from createLiveSession
    const mockLiveSession = {
        roomId: mockChannelId,
        hostId: 'host-id',
        config: {
            size: GameSize.Small,
            numberOfPlayers: 2,
        },
        state: {
            currentTurnPlayerId: 'player1',
            nextPlayerId: 'player2',
            turnTimeRemaining: 30,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
        participants: [
            {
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
                maxAttributes: {
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Health]: 100,
                    [Attribute.Speed]: 7,
                },
                spawnPoint: { row: 0, col: 0 },
                position: { row: 0, col: 0 },
                hasAbandoned: false,
                combatsWon: 0,
                actionsPerRound: 2,
            },
            {
                id: 'player2',
                name: 'Player 2',
                avatar: Avatar.RedWarrior,
                attributeModifier: Attribute.Defense,
                attributes: {
                    [Attribute.Attack]: 8,
                    [Attribute.Defense]: 7,
                    [Attribute.Health]: 100,
                    [Attribute.Speed]: 5,
                },
                maxAttributes: {
                    [Attribute.Attack]: 8,
                    [Attribute.Defense]: 7,
                    [Attribute.Health]: 100,
                    [Attribute.Speed]: 5,
                },
                spawnPoint: { row: 1, col: 1 },
                position: { row: 1, col: 1 },
                hasAbandoned: false,
                combatsWon: 0,
                actionsPerRound: 2,
            },
        ],
        worldMap: {
            size: GameSize.Small,
            terrain: [[]],
            objects: [],
        },
    } as LiveSession;

    beforeEach(async () => {
        // Mock Logger to avoid console output during tests
        jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(jest.fn());

        // Reset mocks
        deleteSessionMock.mockClear();
        getSessionMock.mockClear();
        releaseCodeMock.mockClear();
        removeSessionMock.mockClear();
        addSessionMock.mockClear();
        createLiveSessionMock.mockClear();
        calculatePossibleMovesMock.mockClear();
        startTimerMock.mockClear();

        // Setup default mock returns
        getSessionMock.mockReturnValue(mockLobby);
        createLiveSessionMock.mockResolvedValue(mockLiveSession);
        calculatePossibleMovesMock.mockReturnValue([]);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SessionTransitionService,
                {
                    provide: SessionDependencies,
                    useValue: {
                        sessionRegistry: {
                            deleteSession: deleteSessionMock,
                            getSession: getSessionMock,
                        },
                        accessCodeService: {
                            releaseCode: releaseCodeMock,
                        },
                        liveSessionOrchestrator: {
                            removeSession: removeSessionMock,
                            addSession: addSessionMock,
                        },
                    } as unknown as SessionDependencies,
                },
                {
                    provide: LiveSessionFactory,
                    useValue: {
                        createLiveSession: createLiveSessionMock,
                    },
                },
                {
                    provide: PlayerMovementFacadeService,
                    useValue: {
                        calculatePossibleMovesForPlayer: calculatePossibleMovesMock,
                    },
                },
                {
                    provide: TimerService,
                    useValue: {
                        startTimer: startTimerMock,
                    },
                },
            ],
        }).compile();

        service = module.get<SessionTransitionService>(SessionTransitionService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('transitionToLiveSession', () => {
        it('should return false if lobby does not exist', async () => {
            getSessionMock.mockReturnValueOnce(null);

            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(false);
            expect(getSessionMock).toHaveBeenCalledWith(mockChannelId);
            expect(createLiveSessionMock).not.toHaveBeenCalled();
        });

        it('should return false if not enough complete players', async () => {
            const lobbyWithOnePlayer = {
                ...mockLobby,
                players: [mockLobby.players[0]],
            };
            getSessionMock.mockReturnValueOnce(lobbyWithOnePlayer);

            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(false);
            expect(getSessionMock).toHaveBeenCalledWith(mockChannelId);
            expect(createLiveSessionMock).not.toHaveBeenCalled();
        });

        it('should return false if live session creation fails', async () => {
            createLiveSessionMock.mockResolvedValueOnce(null);

            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(false);
            expect(getSessionMock).toHaveBeenCalledWith(mockChannelId);
            expect(createLiveSessionMock).toHaveBeenCalled();
            expect(addSessionMock).not.toHaveBeenCalled();
        });

        it('should return false if session registration fails', async () => {
            addSessionMock.mockReturnValueOnce(false);

            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(false);
            expect(createLiveSessionMock).toHaveBeenCalled();
            expect(addSessionMock).toHaveBeenCalledWith(mockLiveSession);
        });

        it('should return false if player verification fails', async () => {
            // Mock a server with no connected sockets
            const mockEmptyServer = {
                in: jest.fn().mockReturnThis(),
                fetchSockets: jest.fn().mockResolvedValue([]),
            } as unknown as Server;

            const result = await service.transitionToLiveSession(mockEmptyServer, mockChannelId);

            expect(result.success).toBe(false);
            expect(createLiveSessionMock).toHaveBeenCalled();
            expect(addSessionMock).toHaveBeenCalledWith(mockLiveSession);
        });

        it('should handle errors when verifying player connections', async () => {
            // Mock a server that throws an error when fetching sockets
            const mockErrorServer = {
                in: jest.fn().mockReturnThis(),
                fetchSockets: jest.fn().mockImplementation(() => {
                    throw new Error('Test error');
                }),
            } as unknown as Server;

            const result = await service.transitionToLiveSession(mockErrorServer, mockChannelId);

            expect(result.success).toBe(false);
        });

        it('should return success and DTO when transition completes', async () => {
            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(true);
            expect(result.initResponse).toBeDefined();
            expect(startTimerMock).toHaveBeenCalledWith(mockChannelId);
            expect(calculatePossibleMovesMock).toHaveBeenCalledWith(mockChannelId, 'player1');
        });

        it('should return false if an error occurs during transition', async () => {
            createLiveSessionMock.mockRejectedValueOnce(new Error('Test error'));

            const result = await service.transitionToLiveSession(mockServer, mockChannelId);

            expect(result.success).toBe(false);
        });
    });

    describe('cleanupAfterGameEnd', () => {
        it('should clean up resources after a game ends', () => {
            const result = service.cleanupAfterGameEnd(mockChannelId);

            expect(result).toBe(true);
            expect(deleteSessionMock).toHaveBeenCalledWith(mockChannelId);
            expect(removeSessionMock).toHaveBeenCalledWith(mockChannelId);
            expect(releaseCodeMock).toHaveBeenCalledWith(mockChannelId);
        });

        it('should return false if cleanup fails', () => {
            deleteSessionMock.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            const result = service.cleanupAfterGameEnd(mockChannelId);

            expect(result).toBe(false);
            // Reset the mock for other tests
            deleteSessionMock.mockReturnValue(true);
        });
    });

    describe('getSessionDto', () => {
        it('should return a DTO for a live session', () => {
            const dto = service.getSessionDto(mockLiveSession);

            expect(dto).toBeDefined();
            expect(dto.channelId).toBe(mockChannelId);
            expect(dto.participants.length).toBe(2);
            expect(calculatePossibleMovesMock).toHaveBeenCalledWith(mockChannelId, 'player1');
        });
    });
});
