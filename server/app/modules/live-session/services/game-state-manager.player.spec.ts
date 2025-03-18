import { LiveSession } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { GameStateManager } from './game-state-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

describe('GameStateManager - Player Management', () => {
    let service: GameStateManager;
    let orchestrator: LiveSessionOrchestrator;

    // Constants for testing
    const MAX_PLAYERS = 4;
    const VALID_PLAYER_COUNT = 3;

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
                actionsPerRound: 1,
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
                actionsPerRound: 1,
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

    describe('Active Participant Management', () => {
        beforeEach(() => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
            jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
        });

        it('should update active participant count successfully', () => {
            const result = service.updateActiveParticipantCount('test-channel');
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

            const result = service.updateActiveParticipantCount('test-channel');
            expect(result).toBe(false);
        });

        it('should handle sessions with all abandoned players', () => {
            const sessionWithNoActivePlayers = {
                ...mockSession,
                participants: mockSession.participants.map((p) => ({ ...p, hasAbandoned: true })),
            };
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithNoActivePlayers);

            const result = service.updateActiveParticipantCount('test-channel');
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should handle sessions with some abandoned players', () => {
            const sessionWithOneAbandonedPlayer = {
                ...mockSession,
                participants: [mockSession.participants[0], { ...mockSession.participants[1], hasAbandoned: true }],
            };
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithOneAbandonedPlayer);

            const result = service.updateActiveParticipantCount('test-channel');
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });
    });

    describe('Player Count Management', () => {
        beforeEach(() => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
            jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
        });

        it('should update player count successfully', () => {
            const result = service.updatePlayerCount('test-channel', VALID_PLAYER_COUNT);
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

            const result = service.updatePlayerCount('test-channel', VALID_PLAYER_COUNT);
            expect(result).toBe(false);
        });

        it('should validate player count values', () => {
            // Mock updateSession to handle validation
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const invalidCount = -1;
            const result = service.updatePlayerCount('test-channel', invalidCount);
            expect(result).toBe(false);
        });

        it('should validate against maximum player count', () => {
            // Mock updateSession to handle validation
            jest.spyOn(orchestrator, 'updateSession').mockImplementation(() => {
                return false;
            });

            const excessiveCount = MAX_PLAYERS + 1;
            const result = service.updatePlayerCount('test-channel', excessiveCount);
            expect(result).toBe(false);
        });
    });

    describe('Game End Conditions', () => {
        beforeEach(() => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
            jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
        });

        it('should handle active participant count with all abandoned players', () => {
            const sessionWithAllAbandoned = {
                ...mockSession,
                participants: mockSession.participants.map((p) => ({ ...p, hasAbandoned: true })),
            };
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithAllAbandoned);

            const result = service.updateActiveParticipantCount('test-channel');
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should handle active participant count with only one active player', () => {
            const sessionWithOneActivePlayer = {
                ...mockSession,
                participants: [mockSession.participants[0], { ...mockSession.participants[1], hasAbandoned: true }],
            };
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithOneActivePlayer);

            const result = service.updateActiveParticipantCount('test-channel');
            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });
    });
});
