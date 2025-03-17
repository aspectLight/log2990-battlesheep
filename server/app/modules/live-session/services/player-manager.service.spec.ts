import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Subject } from 'rxjs';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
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
        },
        participants: [createMockPlayer(mockPlayerId), createMockPlayer(mockHostId)],
        worldMap: {
            size: GameSize.Medium,
            terrain: [],
            objects: [],
        },
        onGameEnd: new Subject<void>(),
        endGame: jest.fn(),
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
            expect(loggerMock).toHaveBeenCalled();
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
            expect(loggerMock).toHaveBeenCalled();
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
            expect(loggerMock).toHaveBeenCalled();
        });

        it('should update player position', () => {
            // Setup
            orchestratorMock.updateSession.mockImplementation((channelId, updateFn) => {
                const session = createMockSession();
                updateFn(session);

                // Verify the updates were applied
                const player = session.participants.find((p) => p.id === mockPlayerId);

                // Position updated
                expect(player?.spawnPoint).toEqual(mockNewPosition);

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

        it('should update player position if different from current position', () => {
            const newPosition: GridCoordinate = { row: 10, col: 10 };

            // Setup mock to capture the session updater function
            let capturedUpdater: (session: LiveSession) => void;
            jest.spyOn(orchestratorMock, 'updateSession').mockImplementation((channelId, updater) => {
                capturedUpdater = updater;
                const sessionCopy = JSON.parse(JSON.stringify(createMockSession()));
                updater(sessionCopy);
                return true;
            });

            // Call the method being tested
            const result = service.updatePosition(mockChannelId, mockPlayerId, newPosition);

            // Verify results
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));

            // Apply the updater to a copy of the session and verify it updated correctly
            const sessionCopy = JSON.parse(JSON.stringify(createMockSession()));
            capturedUpdater(sessionCopy);
            expect(sessionCopy.participants[0].position).toEqual(newPosition);
        });

        it('should skip update if new position is same as current position', () => {
            const samePosition = { ...mockPosition };

            // Setup mock to capture the session updater function
            let capturedUpdater: (session: LiveSession) => void;
            jest.spyOn(orchestratorMock, 'updateSession').mockImplementation((channelId, updater) => {
                capturedUpdater = updater;
                const sessionCopy = JSON.parse(JSON.stringify(createMockSession()));
                updater(sessionCopy);
                return true;
            });

            // Call the method being tested
            const result = service.updatePosition(mockChannelId, mockPlayerId, samePosition);

            // Verify results
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));

            // Apply the updater to a copy of the session - nothing should change
            const originalPosition = { ...createMockSession().participants[0].position };
            const sessionCopy = JSON.parse(JSON.stringify(createMockSession()));
            capturedUpdater(sessionCopy);
            expect(sessionCopy.participants[0].position).toEqual(originalPosition);
        });

        it('should correctly update position when respawning to spawn point', () => {
            // Setup spawn point that's different from current position
            const respawnPosition = { ...mockPosition };

            // Setup mock to capture the session updater function
            let capturedUpdater: (session: LiveSession) => void;
            jest.spyOn(orchestratorMock, 'updateSession').mockImplementation((channelId, updater) => {
                capturedUpdater = updater;
                const sessionCopy = JSON.parse(JSON.stringify(createMockSession()));
                updater(sessionCopy);
                return true;
            });

            // Call the method being tested
            const result = service.updatePosition(mockChannelId, mockPlayerId, respawnPosition);

            // Verify results
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));

            // Apply the updater to a copy of the session
            const sessionCopy = JSON.parse(JSON.stringify(createMockSession()));
            capturedUpdater(sessionCopy);
            expect(sessionCopy.participants[0].position).toEqual(respawnPosition);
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
            expect(loggerMock).toHaveBeenCalled();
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
            expect(loggerMock).toHaveBeenCalled();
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

    describe('getPlayer', () => {
        it('should return null if session is not found', () => {
            // Setup
            orchestratorMock.getSession.mockReturnValue(null);

            // Execute
            const result = service.getPlayer(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBeNull();
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(loggerMock).toHaveBeenCalled();
        });

        it('should return null if player is not found in session', () => {
            // Setup
            const mockSession = createMockSession();
            mockSession.participants = [createMockPlayer(mockHostId)]; // Only host in session
            orchestratorMock.getSession.mockReturnValue(mockSession);

            // Execute
            const result = service.getPlayer(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toBeNull();
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(loggerMock).toHaveBeenCalled();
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
});
