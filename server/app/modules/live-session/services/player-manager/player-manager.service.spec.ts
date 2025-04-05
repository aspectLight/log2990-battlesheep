import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PlayerManager } from './player-manager.service';

describe('PlayerManager', () => {
    let service: PlayerManager;
    let orchestratorMock: jest.Mocked<LiveSessionOrchestrator>;
    let loggerMock: jest.SpyInstance;

    // Mock session data
    const mockChannelId = 'test-channel-id';
    const mockPlayerId = 'player-1';
    const mockHostId = 'host-id';

    // Mock initial position
    const mockPosition: GridCoordinate = { row: 5, col: 5 };
    const mockNewPosition: GridCoordinate = { row: 6, col: 7 };

    // Attribute values
    const INITIAL_HEALTH = 100;
    const HEALTH_DECREASE = 50;
    const INITIAL_ATTACK = 10;
    const ATTACK_INCREASE = 15;
    const MAX_ATTACK = 20;
    const INITIAL_DEFENSE = 10;
    const NEW_MOVEMENT_POINTS = 3;
    const CURRENT_MOVEMENT_POINTS = 5;
    const ACTIVE_PARTICIPANTS_COUNT = 1;
    const INITIAL_ACTIONS_PER_ROUND = 2;

    // Create a mock player
    const createMockPlayer = (id: string, hasAbandoned = false): SessionParticipant => ({
        id,
        name: `Player ${id}`,
        avatar: Avatar.BlueWarrior,
        spawnPoint: { ...mockPosition },
        position: { ...mockPosition },
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: INITIAL_ATTACK,
            [Attribute.Defense]: INITIAL_DEFENSE,
            [Attribute.Health]: INITIAL_HEALTH,
            [Attribute.Speed]: CURRENT_MOVEMENT_POINTS,
        },
        maxAttributes: {
            [Attribute.Attack]: MAX_ATTACK,
            [Attribute.Defense]: 20,
            [Attribute.Health]: 150,
            [Attribute.Speed]: 10,
        },
        combatsWon: 0,
        hasAbandoned,
        actionsPerRound: INITIAL_ACTIONS_PER_ROUND,
    });

    // Create a mock session
    const createMockSession = (): LiveSession => ({
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: mockHostId,
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 2,
        },
        state: {
            currentTurnPlayerId: mockPlayerId,
            nextPlayerId: null,
            turnTimeRemaining: 30,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
        participants: [createMockPlayer(mockPlayerId), createMockPlayer(mockHostId)],
        worldMap: {
            size: GameSize.Medium,
            terrain: [],
            objects: [],
        },
    });

    beforeEach(async () => {
        // Create mocks for dependencies
        orchestratorMock = {
            getSession: jest.fn(),
            updateSession: jest.fn(),
        } as unknown as jest.Mocked<LiveSessionOrchestrator>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerManager,
                {
                    provide: LiveSessionOrchestrator,
                    useValue: orchestratorMock,
                },
            ],
        }).compile();

        service = module.get<PlayerManager>(PlayerManager);

        // Mock logger to avoid console output during tests
        loggerMock = jest.spyOn(Logger.prototype, 'warn').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('updateAttributes', () => {
        it('should return false if no attribute changes are provided', () => {
            const result = service.updateAttributes(mockChannelId, mockPlayerId, {});
            expect(result).toBe(false);
            expect(orchestratorMock.updateSession).not.toHaveBeenCalled();
        });

        it('should return false if player is not found', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                session.participants = []; // No players in session
                updateFn(session);
                return false;
            });
            
            // Execute
            const result = service.updateAttributes(mockChannelId, mockPlayerId, { [Attribute.Health]: -10 });
            
            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should update attributes and respect max and min values', () => {
            // Setup
            const attributeChanges: Partial<Record<Attribute, number>> = {
                [Attribute.Health]: -HEALTH_DECREASE, // Decrease health by 50
                [Attribute.Attack]: ATTACK_INCREASE, // Increase attack by 15 (should cap at max)
                [Attribute.Defense]: 0, // No change
            };

            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                updateFn(session);

                // Verify the updates were applied
                const player = session.participants.find((p) => p.id === mockPlayerId);

                // Health decreased to 50
                expect(player?.attributes[Attribute.Health]).toBe(INITIAL_HEALTH - HEALTH_DECREASE);

                // Attack capped at max (20)
                expect(player?.attributes[Attribute.Attack]).toBe(MAX_ATTACK);

                // Defense unchanged
                expect(player?.attributes[Attribute.Defense]).toBe(INITIAL_DEFENSE);

                return true;
            });

            // Execute
            const result = service.updateAttributes(mockChannelId, mockPlayerId, attributeChanges);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });
    });

    describe('updateMovementPoints', () => {
        it('should return false if player is not found', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                session.participants = []; // No players in session
                updateFn(session);
                return false;
            });

            // Execute
            const result = service.updateMovementPoints(mockChannelId, mockPlayerId, NEW_MOVEMENT_POINTS);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should update movement points', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                updateFn(session);

                // Verify the updates were applied
                const player = session.participants.find((p) => p.id === mockPlayerId);

                // Movement points updated
                expect(player?.attributes[Attribute.Speed]).toBe(NEW_MOVEMENT_POINTS);

                return true;
            });

            // Execute
            const result = service.updateMovementPoints(mockChannelId, mockPlayerId, NEW_MOVEMENT_POINTS);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should not update if movement points are the same', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                updateFn(session);
                return true;
            });

            // Execute
            const result = service.updateMovementPoints(mockChannelId, mockPlayerId, CURRENT_MOVEMENT_POINTS);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });
    });

    describe('updatePosition', () => {
        it('should return false if player is not found', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                session.participants = []; // No players in session
                updateFn(session);
                return false;
            });

            // Execute
            const result = service.updatePosition(mockChannelId, mockPlayerId, mockNewPosition);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should update player position', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                updateFn(session);

                // Verify the updates were applied
                const player = session.participants.find((p) => p.id === mockPlayerId);

                // Position updated
                expect(player?.position).toEqual(mockNewPosition);

                return true;
            });

            // Execute
            const result = service.updatePosition(mockChannelId, mockPlayerId, mockNewPosition);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should not update if position is the same', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                updateFn(session);
                return true;
            });

            // Execute
            const result = service.updatePosition(mockChannelId, mockPlayerId, mockPosition);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });
    });

    describe('markPlayerAbandoned', () => {
        it('should return false if player is not found', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                session.participants = []; // No players in session
                updateFn(session);
                return false;
            });

            // Execute
            const result = service.markPlayerAbandoned(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should mark player as abandoned and update active participant count', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                updateFn(session);

                // Verify the updates were applied
                const player = session.participants.find((p) => p.id === mockPlayerId);

                // Player marked as abandoned
                expect(player?.hasAbandoned).toBe(true);

                // Active participant count decreased
                expect(session.state.activeParticipantCount).toBe(ACTIVE_PARTICIPANTS_COUNT);

                return true;
            });

            // Execute
            const result = service.markPlayerAbandoned(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should not update if player is already abandoned', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                // Set player as already abandoned
                session.participants = [{ ...createMockPlayer(mockPlayerId, true) }, createMockPlayer(mockHostId)];
                updateFn(session);
                return true;
            });

            // Execute
            const result = service.markPlayerAbandoned(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });
    });

    describe('incrementCombatsWon', () => {
        it('should return false if player is not found', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                session.participants = []; // No players in session
                updateFn(session);
                return false;
            });

            // Execute
            const result = service.incrementCombatsWon(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should increment combats won for player', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                updateFn(session);

                // Verify the updates were applied
                const player = session.participants.find((p) => p.id === mockPlayerId);

                // Combats won incremented
                expect(player?.combatsWon).toBe(1);

                return true;
            });

            // Execute
            const result = service.incrementCombatsWon(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });
    });

    describe('decrementActionsPerRound', () => {
        it('should return false if player is not found', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                session.participants = []; // No players in session
                updateFn(session);
                return false;
            });

            // Execute
            const result = service.decrementActionsPerRound(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should decrement actions per round for player', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                updateFn(session);

                // Verify the updates were applied
                const player = session.participants.find((p) => p.id === mockPlayerId);

                // Actions per round decremented
                expect(player?.actionsPerRound).toBe(INITIAL_ACTIONS_PER_ROUND - 1);

                return true;
            });

            // Execute
            const result = service.decrementActionsPerRound(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should not decrement if actions per round is already 0', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                // Set player with 0 actions
                const player = createMockPlayer(mockPlayerId);
                player.actionsPerRound = 0;
                session.participants = [player, createMockPlayer(mockHostId)];
                
                updateFn(session);

                // Verify the value is still 0
                const updatedPlayer = session.participants.find((p) => p.id === mockPlayerId);
                expect(updatedPlayer?.actionsPerRound).toBe(0);

                return true;
            });

            // Execute
            const result = service.decrementActionsPerRound(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });
    });

    describe('updateActionsPerRound', () => {
        it('should return false if player is not found', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                session.participants = []; // No players in session
                updateFn(session);
                return false;
            });

            // Execute
            const result = service.updateActionsPerRound(mockChannelId, mockPlayerId, 1);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });

        it('should update actions per round for player', () => {
            // Setup
            const newActionsCount = 4;
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                updateFn(session);

                // Verify the updates were applied
                const player = session.participants.find((p) => p.id === mockPlayerId);

                // Actions per round updated
                expect(player?.actionsPerRound).toBe(newActionsCount);

                return true;
            });

            // Execute
            const result = service.updateActionsPerRound(mockChannelId, mockPlayerId, newActionsCount);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
        });
    });

    describe('getPlayer', () => {
        it('should return null if session is not found', () => {
            // Setup
            orchestratorMock.getSession.mockReturnValue(null);

            // Execute
            const result = service.getPlayer(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBeNull();
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should return null if player is not found in session', () => {
            // Setup
            const session = createMockSession();
            session.participants = [createMockPlayer('different-player-id')];
            orchestratorMock.getSession.mockReturnValue(session);

            // Execute
            const result = service.getPlayer(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBeNull();
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should return player if found in session', () => {
            // Setup
            const mockPlayer = createMockPlayer(mockPlayerId);
            const mockSession = createMockSession();
            orchestratorMock.getSession.mockReturnValue(mockSession);

            // Execute
            const result = service.getPlayer(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toEqual(mockPlayer);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });
    });

    describe('admin/test', () => {
        it('should perform a smoke test of the service', () => {
            // Setup
            const mockSession = createMockSession();
            orchestratorMock.getSession.mockReturnValue(mockSession);
            orchestratorMock.updateSession.mockReturnValue(true);
            
            // Test getPlayer
            const player = service.getPlayer(mockChannelId, mockPlayerId);
            expect(player).not.toBeNull();
            
            // Test updateAttributes
            const attributeUpdateResult = service.updateAttributes(
                mockChannelId, 
                mockPlayerId, 
                { [Attribute.Health]: -10 }
            );
            expect(attributeUpdateResult).toBe(true);
            
            // Test updateMovementPoints
            const movementUpdateResult = service.updateMovementPoints(
                mockChannelId,
                mockPlayerId,
                4
            );
            expect(movementUpdateResult).toBe(true);
            
            // Test updatePosition
            const positionUpdateResult = service.updatePosition(
                mockChannelId,
                mockPlayerId,
                { row: 8, col: 8 }
            );
            expect(positionUpdateResult).toBe(true);
            
            // Test incrementCombatsWon
            const combatsWonResult = service.incrementCombatsWon(mockChannelId, mockPlayerId);
            expect(combatsWonResult).toBe(true);
            
            // Test decrementActionsPerRound
            const decrementResult = service.decrementActionsPerRound(mockChannelId, mockPlayerId);
            expect(decrementResult).toBe(true);
            
            // Test updateActionsPerRound
            const actionsUpdateResult = service.updateActionsPerRound(mockChannelId, mockPlayerId, 3);
            expect(actionsUpdateResult).toBe(true);
        });
    });
});
