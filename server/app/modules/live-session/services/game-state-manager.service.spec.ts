import { LiveSession } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Subject } from 'rxjs';
import { TURN_CONSTANTS } from '../constants/turn.constants';
import { EventBusService } from './event-bus.service';
import { GameStateManager } from './game-state-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

describe('GameStateManager', () => {
    let service: GameStateManager;
    let orchestrator: jest.Mocked<LiveSessionOrchestrator>;
    let logger: jest.Mocked<Logger>;
    let eventBus: jest.Mocked<EventBusService>;
    const mockChannelId = 'test-channel';

    const DEFAULT_PLAYER_COUNT = 4;

    const mockParticipant = {
        id: 'player1',
        name: 'Player 1',
        avatar: Avatar.BlueArcher,
        hasAbandoned: false,
        spawnPoint: { row: 0, col: 0 },
        position: { row: 0, col: 0 },
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Speed]: 5,
        },
        maxAttributes: {
            [Attribute.Health]: 100,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Speed]: 5,
        },
        attributeModifier: Attribute.Attack,
        combatsWon: 0,
    };

    const mockState = {
        currentTurnPlayerId: 'player1',
        nextPlayerId: 'player2',
        turnTimeRemaining: TURN_CONSTANTS.defaultTurnDurationSeconds,
        activeParticipantCount: 2,
    };

    const mockConfig = {
        numberOfPlayers: DEFAULT_PLAYER_COUNT,
        size: GameSize.Medium,
    };

    const mockSession: LiveSession = {
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: 'player1',
        participants: [
            { ...mockParticipant, id: 'player1', hasAbandoned: false },
            { ...mockParticipant, id: 'player2', hasAbandoned: false },
            { ...mockParticipant, id: 'player3', hasAbandoned: true },
        ],
        state: mockState,
        config: mockConfig,
        worldMap: {
            size: GameSize.Medium,
            terrain: [],
            objects: [],
        },
        onGameEnd: new Subject<void>(),
        endGame: jest.fn(),
    };

    beforeEach(async () => {
        const loggerMock = {
            debug: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        const eventBusMock = {
            emit: jest.fn(),
            on: jest.fn(),
        };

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
                {
                    provide: Logger,
                    useValue: loggerMock,
                },
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
            ],
        }).compile();

        service = module.get<GameStateManager>(GameStateManager);
        orchestrator = module.get(LiveSessionOrchestrator);
        logger = module.get(Logger);
        eventBus = module.get(EventBusService);

        // Setup default mock behavior
        orchestrator.getSession.mockReturnValue(mockSession);
        orchestrator.updateSession.mockReturnValue(true);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('updateSessionState', () => {
        it('should update session state using provided function', () => {
            const updateFn = jest.fn().mockImplementation((state) => ({
                ...state,
                turnTimeRemaining: 30,
            }));

            const result = service.updateSessionState(mockChannelId, updateFn);

            expect(result).toBe(true);
            expect(updateFn).toHaveBeenCalledWith(mockSession.state);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should handle session not found', () => {
            orchestrator.getSession.mockReturnValue(null);
            const updateFn = jest.fn();

            const result = service.updateSessionState(mockChannelId, updateFn);

            expect(result).toBe(false);
            expect(updateFn).not.toHaveBeenCalled();
            expect(logger.warn).toHaveBeenCalledWith(`Cannot update state: Session ${mockChannelId} not found`);
        });

        it('should handle update function errors', () => {
            const error = new Error('Test error');
            const updateFn = jest.fn().mockImplementation(() => {
                throw error;
            });

            const result = service.updateSessionState(mockChannelId, updateFn);

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalledWith(`Error updating session state: ${error.message}`);
        });
    });

    describe('updateCurrentTurnPlayer', () => {
        it('should update current turn player successfully', () => {
            const newPlayerId = 'player2';
            const result = service.updateCurrentTurnPlayer(mockChannelId, newPlayerId);

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
            expect(mockSession.state.currentTurnPlayerId).toBe(newPlayerId);
        });
    });

    describe('updateTurnState', () => {
        it('should update turn state with new player and time', () => {
            const newPlayerId = 'player2';
            const newTime = TURN_CONSTANTS.defaultTurnDurationSeconds / 2;
            const result = service.updateTurnState(mockChannelId, newPlayerId, newTime);

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
            expect(mockSession.state.currentTurnPlayerId).toBe(newPlayerId);
            expect(mockSession.state.turnTimeRemaining).toBe(newTime);
        });
    });

    describe('updateTurnTimeRemaining', () => {
        it('should update turn time remaining', () => {
            const newTime = TURN_CONSTANTS.defaultTurnDurationSeconds / 2;
            const result = service.updateTurnTimeRemaining(mockChannelId, newTime);

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
            expect(mockSession.state.turnTimeRemaining).toBe(newTime);
        });
    });

    describe('updateActiveParticipantCount', () => {
        it('should update active participant count based on non-abandoned players', () => {
            const result = service.updateActiveParticipantCount(mockChannelId);

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
            expect(mockSession.state.activeParticipantCount).toBe(2); // 2 non-abandoned players
        });
    });

    describe('updatePlayerCount', () => {
        it('should update player count in session config', () => {
            const newCount = DEFAULT_PLAYER_COUNT + 1;
            const result = service.updatePlayerCount(mockChannelId, newCount);

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
            expect(mockSession.config.numberOfPlayers).toBe(newCount);
        });
    });

    describe('advanceToNextTurn', () => {
        it('should advance to next active player', () => {
            const result = service.advanceToNextTurn(mockChannelId, TURN_CONSTANTS.defaultTurnDurationSeconds);

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
            expect(mockSession.state.currentTurnPlayerId).toBe('player2');
            expect(mockSession.state.turnTimeRemaining).toBe(TURN_CONSTANTS.defaultTurnDurationSeconds);
        });

        it('should handle session not found', () => {
            orchestrator.getSession.mockReturnValue(null);

            const result = service.advanceToNextTurn(mockChannelId, TURN_CONSTANTS.defaultTurnDurationSeconds);

            expect(result).toBe(false);
            expect(logger.warn).toHaveBeenCalledWith(`Cannot advance turn: Session ${mockChannelId} not found`);
        });

        it('should handle no active players', () => {
            const sessionWithNoPlayers = {
                ...mockSession,
                state: {
                    ...mockSession.state,
                    activeParticipantCount: 0,
                },
            };
            orchestrator.getSession.mockReturnValue(sessionWithNoPlayers);

            const result = service.advanceToNextTurn(mockChannelId, TURN_CONSTANTS.defaultTurnDurationSeconds);

            expect(result).toBe(false);
            expect(logger.warn).toHaveBeenCalledWith(`Cannot advance turn: No active players in session ${mockChannelId}`);
        });
    });

    describe('getSessionState', () => {
        it('should return session state if found', () => {
            const result = service.getSessionState(mockChannelId);
            expect(result).toBe(mockSession);
        });

        it('should return null if session not found', () => {
            orchestrator.getSession.mockReturnValueOnce(null);
            const result = service.getSessionState(mockChannelId);
            expect(result).toBeNull();
        });
    });

    it('should initialize game state', () => {
        const channelId = 'test-channel';
        service.initializeGameState(channelId);

        expect(logger.debug).toHaveBeenCalledWith(`Initialized game state for channel: ${channelId}`);
    });

    it('should update game state', () => {
        const channelId = 'test-channel';
        const state = { turn: 1, players: [] };
        service.updateGameState(channelId, state);

        expect(logger.debug).toHaveBeenCalledWith(`Updated game state for channel: ${channelId}`);
        expect(eventBus.emit).toHaveBeenCalled();
    });

    it('should get game state', () => {
        const channelId = 'test-channel';
        const state = { turn: 1, players: [] };
        service.updateGameState(channelId, state);

        const result = service.getGameState(channelId);
        expect(result).toEqual(state);
        expect(logger.debug).toHaveBeenCalledWith(`Retrieved game state for channel: ${channelId}`);
    });

    it('should handle non-existent game state', () => {
        const channelId = 'non-existent';
        const result = service.getGameState(channelId);

        expect(result).toBeUndefined();
        expect(logger.warn).toHaveBeenCalledWith(`No game state found for channel: ${channelId}`);
    });
});
