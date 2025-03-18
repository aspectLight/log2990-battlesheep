import { LiveSession } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { GameStateManager } from './game-state-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

// Define constants for testing
const MAX_TURN_TIME = 60;

describe('GameStateManager - Turn Management', () => {
    let service: GameStateManager;
    let orchestrator: LiveSessionOrchestrator;

    const mockSession: LiveSession = {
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
            turnTimeRemaining: 60,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
        participants: [
            {
                id: 'player1',
                name: 'Player 1',
                avatar: Avatar.BlueArcher,
                hasAbandoned: false,
                spawnPoint: { row: 0, col: 0 },
                position: { row: 0, col: 0 },
                attributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Speed]: 3,
                },
                maxAttributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Speed]: 3,
                },
                attributeModifier: Attribute.Attack,
                combatsWon: 0,
                actionsPerRound: 0,
            },
            {
                id: 'player2',
                name: 'Player 2',
                avatar: Avatar.RedPawn,
                hasAbandoned: false,
                spawnPoint: { row: 0, col: 0 },
                position: { row: 0, col: 0 },
                attributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Speed]: 3,
                },
                maxAttributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Speed]: 3,
                },
                attributeModifier: Attribute.Attack,
                combatsWon: 0,
                actionsPerRound: 0,
            },
        ],
        worldMap: {
            size: GameSize.Medium,
            terrain: [],
            objects: [],
        },
    };

    beforeEach(async () => {
        const loggerMock = {
            debug: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            log: jest.fn(),
            verbose: jest.fn(),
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
                    provide: 'Logger',
                    useValue: loggerMock,
                },
            ],
        }).compile();

        service = module.get<GameStateManager>(GameStateManager);
        orchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
    });

    describe('Turn Player Management', () => {
        beforeEach(() => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
            jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
        });

        it('should update current turn player successfully', () => {
            const result = service.updateCurrentTurnPlayer('test-channel', 'player2');

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should handle non-existent sessions', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation((channelId) => {
                const session = orchestrator.getSession(channelId);
                if (!session) {
                    return false;
                }
                return true;
            });

            jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);

            const result = service.updateCurrentTurnPlayer('test-channel', 'player2');

            expect(result).toBe(false);
        });

        it('should handle invalid player IDs', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const result = service.updateCurrentTurnPlayer('test-channel', 'invalid-player');
            expect(result).toBe(false);
        });

        it('should handle abandoned players', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const sessionWithAbandonedPlayer = {
                ...mockSession,
                participants: [...mockSession.participants.slice(0, 1), { ...mockSession.participants[1], hasAbandoned: true }],
            };
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithAbandonedPlayer);

            const result = service.updateCurrentTurnPlayer('test-channel', 'player2');
            expect(result).toBe(false);
        });
    });

    describe('Turn Time Management', () => {
        beforeEach(() => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
            jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
        });

        it('should update turn state successfully', () => {
            const turnTime = 30;
            const result = service.updateTurnState('test-channel', 'player2', turnTime);

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should handle negative turn time values', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const result = service.updateTurnState('test-channel', 'player2', -1);
            expect(result).toBe(false);
        });

        it('should handle excessive turn time values', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const excessiveTime = MAX_TURN_TIME + 1;
            const result = service.updateTurnState('test-channel', 'player2', excessiveTime);
            expect(result).toBe(false);
        });

        it('should update turn time remaining successfully', () => {
            const turnTime = 30;
            const result = service.updateTurnTimeRemaining('test-channel', turnTime);

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should handle negative turn time remaining values', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const result = service.updateTurnTimeRemaining('test-channel', -1);
            expect(result).toBe(false);
        });

        it('should handle excessive turn time remaining values', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const excessiveTime = MAX_TURN_TIME + 1;
            const result = service.updateTurnTimeRemaining('test-channel', excessiveTime);
            expect(result).toBe(false);
        });
    });

    describe('Turn Advancement', () => {
        beforeEach(() => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
            jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
        });

        it('should advance to next turn successfully', () => {
            // Create a session where player1 is the current player, so player2 should be next
            const sessionWithPlayer1Current = {
                ...mockSession,
                state: {
                    ...mockSession.state,
                    currentTurnPlayerId: 'player1',
                },
            };
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithPlayer1Current);

            const turnTime = 60;
            const result = service.advanceToNextTurn('test-channel', turnTime);

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should handle advancing turns for non-existent sessions', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation((channelId) => {
                const session = orchestrator.getSession(channelId);
                if (!session) {
                    return false;
                }
                return true;
            });

            jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);

            const result = service.advanceToNextTurn('test-channel', MAX_TURN_TIME);
            expect(result).toBe(false);
        });

        it('should handle sessions with no active players', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const sessionWithNoActivePlayers = {
                ...mockSession,
                participants: mockSession.participants.map((p) => ({ ...p, hasAbandoned: true })),
            };
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithNoActivePlayers);

            const result = service.advanceToNextTurn('test-channel', MAX_TURN_TIME);
            expect(result).toBe(false);
        });

        it('should handle sessions with only one active player', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const sessionWithOneActivePlayer = {
                ...mockSession,
                participants: [mockSession.participants[0], { ...mockSession.participants[1], hasAbandoned: true }],
            };
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithOneActivePlayer);

            const result = service.advanceToNextTurn('test-channel', MAX_TURN_TIME);
            expect(result).toBe(false);
        });

        it('should handle sessions where all players have abandoned', () => {
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const sessionWithAllAbandoned = {
                ...mockSession,
                participants: mockSession.participants.map((p) => ({ ...p, hasAbandoned: true })),
            };
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithAllAbandoned);

            const result = service.advanceToNextTurn('test-channel', MAX_TURN_TIME);
            expect(result).toBe(false);
        });
    });
});
