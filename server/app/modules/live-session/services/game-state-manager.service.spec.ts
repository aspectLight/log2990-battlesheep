import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { GameStateManager } from './game-state-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

describe('GameStateManager', () => {
    let service: GameStateManager;
    let orchestrator: LiveSessionOrchestrator;
    let loggerMock: Record<string, jest.Mock>;

    // Constants from the service
    const MAX_TURN_TIME_SECONDS = 60;
    const HALF_TURN_TIME = MAX_TURN_TIME_SECONDS / 2;
    const PARTICIPANT_HEALTH = 100;
    const PARTICIPANT_ATTACK = 10;
    const PARTICIPANT_DEFENSE = 5;
    const PARTICIPANT_SPEED = 3;
    const ACTIVE_PARTICIPANTS = 2;
    const VALID_PLAYER_COUNT = 3;
    const MAX_PLAYERS = 4;
    const EXCEEDED_MAX_PLAYERS = MAX_PLAYERS + 1;
    const DEFAULT_GRID_POSITION = { row: 0, col: 0 };

    const createMockSession = (overrides = {}): LiveSession => ({
        channelId: 'test-channel',
        roomId: 'test-channel',
        hostId: 'player1',
        config: {
            numberOfPlayers: 2,
            size: GameSize.Medium,
        },
        state: {
            currentTurnPlayerId: 'player1',
            nextPlayerId: 'player2',
            turnTimeRemaining: MAX_TURN_TIME_SECONDS,
            activeParticipantCount: ACTIVE_PARTICIPANTS,
            debugModeEnabled: false,
        },
        participants: [
            {
                id: 'player1',
                name: 'Player 1',
                avatar: Avatar.BlueArcher,
                hasAbandoned: false,
                spawnPoint: DEFAULT_GRID_POSITION,
                position: DEFAULT_GRID_POSITION,
                attributes: {
                    [Attribute.Health]: PARTICIPANT_HEALTH,
                    [Attribute.Attack]: PARTICIPANT_ATTACK,
                    [Attribute.Defense]: PARTICIPANT_DEFENSE,
                    [Attribute.Speed]: PARTICIPANT_SPEED,
                },
                maxAttributes: {
                    [Attribute.Health]: PARTICIPANT_HEALTH,
                    [Attribute.Attack]: PARTICIPANT_ATTACK,
                    [Attribute.Defense]: PARTICIPANT_DEFENSE,
                    [Attribute.Speed]: PARTICIPANT_SPEED,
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
                spawnPoint: DEFAULT_GRID_POSITION,
                position: DEFAULT_GRID_POSITION,
                attributes: {
                    [Attribute.Health]: PARTICIPANT_HEALTH,
                    [Attribute.Attack]: PARTICIPANT_ATTACK,
                    [Attribute.Defense]: PARTICIPANT_DEFENSE,
                    [Attribute.Speed]: PARTICIPANT_SPEED,
                },
                maxAttributes: {
                    [Attribute.Health]: PARTICIPANT_HEALTH,
                    [Attribute.Attack]: PARTICIPANT_ATTACK,
                    [Attribute.Defense]: PARTICIPANT_DEFENSE,
                    [Attribute.Speed]: PARTICIPANT_SPEED,
                },
                attributeModifier: Attribute.Attack,
                combatsWon: 0,
                actionsPerRound: 1,
            },
        ],
        worldMap: {
            size: GameSize.Medium,
            terrain: [],
            objects: [],
        },
        ...overrides,
    });

    beforeEach(async () => {
        loggerMock = {
            debug: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            log: jest.fn(),
            verbose: jest.fn(),
        };

        // Mock the Logger class
        const mockLogger = {
            debug: loggerMock.debug,
            warn: loggerMock.warn,
            error: loggerMock.error,
            log: loggerMock.log,
            verbose: loggerMock.verbose,
        };

        jest.spyOn(Logger.prototype, 'warn').mockImplementation(mockLogger.warn);
        jest.spyOn(Logger.prototype, 'log').mockImplementation(mockLogger.log);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(mockLogger.error);
        jest.spyOn(Logger.prototype, 'debug').mockImplementation(mockLogger.debug);
        jest.spyOn(Logger.prototype, 'verbose').mockImplementation(mockLogger.verbose);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameStateManager,
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn(),
                        updateSession: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = module.get<GameStateManager>(GameStateManager);
        orchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);

        jest.spyOn(orchestrator, 'getSession').mockReturnValue(createMockSession());
        jest.spyOn(orchestrator, 'updateSession').mockImplementation((channelId, updateFn) => {
            const session = orchestrator.getSession(channelId);
            if (!session) return false;
            updateFn(session);
            return true;
        });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('Game State Management', () => {
        it('should get session state', () => {
            const session = service.getSessionState('test-channel');
            expect(session).toBeDefined();
            expect(session?.channelId).toBe('test-channel');
        });

        it('should return null for non-existent session state', () => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);
            const state = service.getSessionState('non-existent');
            expect(state).toBeNull();
        });
    });

    describe('Session State Management', () => {
        it('should update session state successfully', () => {
            const result = service.updateSessionState('test-channel', (state) => {
                state.turnTimeRemaining = HALF_TURN_TIME;
                return state;
            });

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should handle non-existent sessions in updateSessionState', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation((channelId) => {
                const session = orchestrator.getSession(channelId);
                if (!session) {
                    return false;
                }
                return true;
            });

            jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);

            const result = service.updateSessionState('invalid-channel', (state) => state);

            expect(result).toBe(false);
        });

        it('should handle invalid state updates', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const errorFn = (): SessionState => {
                throw new Error('Test error');
            };

            const result = service.updateSessionState('test-channel', errorFn);
            expect(result).toBe(false);
        });
    });

    describe('Turn Management', () => {
        it('should update current turn player successfully', () => {
            const result = service.updateCurrentTurnPlayer('test-channel', 'player2');

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should handle non-existent sessions in updateCurrentTurnPlayer', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation((channelId) => {
                const session = orchestrator.getSession(channelId);
                if (!session) {
                    return false;
                }
                return true;
            });

            jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);

            const result = service.updateCurrentTurnPlayer('invalid-channel', 'player1');

            expect(result).toBe(false);
        });

        it('should update turn state with valid parameters', () => {
            const result = service.updateTurnState('test-channel', 'player2', HALF_TURN_TIME);
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should update turn time remaining with valid time', () => {
            const result = service.updateTurnTimeRemaining('test-channel', HALF_TURN_TIME);
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });
    });

    describe('Participant Management', () => {
        it('should update active participant count', () => {
            const result = service.updateActiveParticipantCount('test-channel');
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should update player count with valid count', () => {
            const result = service.updatePlayerCount('test-channel', VALID_PLAYER_COUNT);
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should handle negative player count', () => {
            const result = service.updatePlayerCount('test-channel', -1);
            expect(result).toBe(false);
            expect(loggerMock.warn).toHaveBeenCalledWith('Invalid player count: -1');
        });

        it('should handle player count exceeding maximum', () => {
            const result = service.updatePlayerCount('test-channel', EXCEEDED_MAX_PLAYERS);
            expect(result).toBe(false);
            expect(loggerMock.warn).toHaveBeenCalledWith(`Player count exceeds maximum allowed: ${EXCEEDED_MAX_PLAYERS}`);
        });

        it('should handle non-existent session when updating player count', () => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);
            const result = service.updatePlayerCount('test-channel', 2);
            expect(result).toBe(false);
            expect(loggerMock.warn).toHaveBeenCalledWith('Cannot update state: Session test-channel not found');
        });
    });

    describe('Turn Advancement', () => {
        it('should advance to next turn with valid parameters', () => {
            const result = service.advanceToNextTurn('test-channel', MAX_TURN_TIME_SECONDS);
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });
    });

    describe('Session Access', () => {
        it('should get session state', () => {
            const session = service.getSessionState('test-channel');
            expect(session).toBeDefined();
            expect(session?.channelId).toBe('test-channel');
        });

        it('should return null for non-existent session', () => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);
            const session = service.getSessionState('non-existent');
            expect(session).toBeNull();
        });
    });

    describe('Session Administration', () => {
        it('should update session admin successfully', () => {
            const result = service.updateSessionAdmin('test-channel', 'new-admin');
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
            expect(loggerMock.log).toHaveBeenCalledWith('Updated admin for session test-channel to new-admin');
        });

        it('should handle failure when updating session admin', () => {
            jest.spyOn(orchestrator, 'updateSession').mockReturnValue(false);
            const result = service.updateSessionAdmin('test-channel', 'new-admin');
            expect(result).toBe(false);
        });
    });

    describe('Turn Advancement Edge Cases', () => {
        it('should handle non-existent session when advancing turn', () => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);
            const result = service.advanceToNextTurn('test-channel', MAX_TURN_TIME_SECONDS);
            expect(result).toBe(false);
            expect(loggerMock.warn).toHaveBeenCalledWith('Cannot advance turn: Session test-channel not found');
        });

        it('should handle session with no active players when advancing turn', () => {
            const mockSessionWithNoActivePlayers = createMockSession({
                participants: [
                    { ...createMockSession().participants[0], hasAbandoned: true },
                    { ...createMockSession().participants[1], hasAbandoned: true },
                ],
            });
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSessionWithNoActivePlayers);

            const result = service.advanceToNextTurn('test-channel', MAX_TURN_TIME_SECONDS);
            expect(result).toBe(false);
            expect(loggerMock.warn).toHaveBeenCalledWith('Cannot advance turn: No active players in session test-channel');
        });

        it('should advance to first player when current player is last in list', () => {
            const mockSession = createMockSession();
            mockSession.state.currentTurnPlayerId = mockSession.participants[1].id;
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);

            const result = service.advanceToNextTurn('test-channel', MAX_TURN_TIME_SECONDS);
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });
    });
});
