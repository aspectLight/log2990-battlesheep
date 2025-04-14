import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { GameStateManager } from './game-state-manager.service';

describe('GameStateManager', () => {
    let service: GameStateManager;
    let orchestratorMock: Partial<LiveSessionOrchestrator>;

    // Mock data
    const mockChannelId = 'test-channel-id';
    const mockPlayerId1 = 'player-1';
    const mockPlayerId2 = 'player-2';
    const mockPlayerId3 = 'player-3';
    const mockTurnTime = 60;

    const createMockSession = (): LiveSession => ({
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: mockPlayerId1,
        state: {
            currentTurnPlayerId: mockPlayerId1,
            nextPlayerId: mockPlayerId2,
            turnTimeRemaining: mockTurnTime,
            activeParticipantCount: 3,
            debugModeEnabled: false,
        },
        config: {
            numberOfPlayers: 3,
            size: GameSize.Medium,
        },
        participants: [
            {
                id: mockPlayerId1,
                hasAbandoned: false,
                name: 'Player 1',
                avatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Attack,
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Speed]: 5,
                    [Attribute.Attack]: 3,
                    [Attribute.Defense]: 2,
                },
                maxAttributes: {
                    [Attribute.Health]: 15,
                    [Attribute.Speed]: 8,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 4,
                },
                spawnPoint: { row: 0, col: 0 } as GridCoordinate,
                position: { row: 0, col: 0 } as GridCoordinate,
                combatsWon: 0,
                actionsPerRound: 2,
                inventory: [],
            },
            {
                id: mockPlayerId2,
                hasAbandoned: false,
                name: 'Player 2',
                avatar: Avatar.BlueArcher,
                attributeModifier: Attribute.Speed,
                attributes: {
                    [Attribute.Health]: 8,
                    [Attribute.Speed]: 7,
                    [Attribute.Attack]: 2,
                    [Attribute.Defense]: 3,
                },
                maxAttributes: {
                    [Attribute.Health]: 12,
                    [Attribute.Speed]: 10,
                    [Attribute.Attack]: 4,
                    [Attribute.Defense]: 5,
                },
                spawnPoint: { row: 1, col: 1 } as GridCoordinate,
                position: { row: 1, col: 1 } as GridCoordinate,
                combatsWon: 0,
                actionsPerRound: 2,
                inventory: [],
            },
            {
                id: mockPlayerId3,
                hasAbandoned: false,
                name: 'Player 3',
                avatar: Avatar.RedWarrior,
                attributeModifier: Attribute.Defense,
                attributes: {
                    [Attribute.Health]: 9,
                    [Attribute.Speed]: 6,
                    [Attribute.Attack]: 4,
                    [Attribute.Defense]: 4,
                },
                maxAttributes: {
                    [Attribute.Health]: 14,
                    [Attribute.Speed]: 9,
                    [Attribute.Attack]: 6,
                    [Attribute.Defense]: 6,
                },
                spawnPoint: { row: 2, col: 2 } as GridCoordinate,
                position: { row: 2, col: 2 } as GridCoordinate,
                combatsWon: 0,
                actionsPerRound: 2,
                inventory: [],
            },
        ],
        worldMap: {
            size: GameSize.Medium,
            terrain: [],
            objects: [],
        },
    });

    beforeEach(async () => {
        // Create mock for LiveSessionOrchestrator
        orchestratorMock = {
            updateSession: jest.fn().mockImplementation((channelId, updateFn) => {
                // Mock successful update
                try {
                    const session = createMockSession();
                    updateFn(session);
                    return true;
                } catch (error) {
                    return false;
                }
            }),
            getSession: jest.fn().mockImplementation(() => createMockSession()),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [GameStateManager, { provide: LiveSessionOrchestrator, useValue: orchestratorMock }],
        }).compile();

        service = module.get<GameStateManager>(GameStateManager);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('updateCurrentTurnPlayer', () => {
        it('should update the current turn player ID', () => {
            // Arrange
            const updateSpy = jest.spyOn(service, 'updateSessionState');

            // Act
            const result = service.updateCurrentTurnPlayer(mockChannelId, mockPlayerId2);

            // Assert
            expect(result).toBe(true);
            expect(updateSpy).toHaveBeenCalledWith(mockChannelId, expect.any(Function));

            // Test the callback function
            const updateFn = updateSpy.mock.calls[0][1];
            const state = {
                currentTurnPlayerId: mockPlayerId1,
                nextPlayerId: null,
                turnTimeRemaining: 60,
                activeParticipantCount: 3,
                debugModeEnabled: false,
            } as SessionState;
            const updatedState = updateFn(state);
            expect(updatedState.currentTurnPlayerId).toBe(mockPlayerId2);
        });
    });

    describe('updateSessionAdmin', () => {
        it('should update the session admin ID', () => {
            // Arrange
            const newAdminId = mockPlayerId2;

            // Act
            const result = service.updateSessionAdmin(mockChannelId, newAdminId);

            // Assert
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));

            // Test the callback function
            const updateFn = (orchestratorMock.updateSession as jest.Mock).mock.calls[0][1];
            const session = createMockSession();
            updateFn(session);
            expect(session.hostId).toBe(newAdminId);
        });
    });

    describe('updateSessionState', () => {
        it('should update the session state using the provided function', () => {
            // Arrange
            const updateFn = jest.fn().mockImplementation((state: SessionState) => {
                state.currentTurnPlayerId = mockPlayerId2;
                return state;
            });

            // Act
            const result = service.updateSessionState(mockChannelId, updateFn);

            // Assert
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));

            // Test the callback function
            const sessionUpdateFn = (orchestratorMock.updateSession as jest.Mock).mock.calls[0][1];
            const session = createMockSession();
            sessionUpdateFn(session);
            expect(updateFn).toHaveBeenCalledWith(session.state);
        });
    });

    describe('updateTurnState', () => {
        it('should update both player ID and turn time', () => {
            // Arrange
            const updateSpy = jest.spyOn(service, 'updateSessionState');
            const newPlayerId = mockPlayerId2;
            const newTurnTime = 30;

            // Act
            const result = service.updateTurnState(mockChannelId, newPlayerId, newTurnTime);

            // Assert
            expect(result).toBe(true);
            expect(updateSpy).toHaveBeenCalledWith(mockChannelId, expect.any(Function));

            // Test the callback function
            const updateFn = updateSpy.mock.calls[0][1];
            const state = {
                currentTurnPlayerId: mockPlayerId1,
                nextPlayerId: null,
                turnTimeRemaining: mockTurnTime,
                activeParticipantCount: 3,
                debugModeEnabled: false,
            } as SessionState;
            const updatedState = updateFn(state);
            expect(updatedState.currentTurnPlayerId).toBe(newPlayerId);
            expect(updatedState.turnTimeRemaining).toBe(newTurnTime);
        });
    });

    describe('updateTurnTimeRemaining', () => {
        it('should update only the turn time remaining', () => {
            // Arrange
            const updateSpy = jest.spyOn(service, 'updateSessionState');
            const newTurnTime = 30;

            // Act
            const result = service.updateTurnTimeRemaining(mockChannelId, newTurnTime);

            // Assert
            expect(result).toBe(true);
            expect(updateSpy).toHaveBeenCalledWith(mockChannelId, expect.any(Function));

            // Test the callback function
            const updateFn = updateSpy.mock.calls[0][1];
            const state = {
                currentTurnPlayerId: mockPlayerId1,
                nextPlayerId: null,
                turnTimeRemaining: mockTurnTime,
                activeParticipantCount: 3,
                debugModeEnabled: false,
            } as SessionState;
            const updatedState = updateFn(state);
            expect(updatedState.currentTurnPlayerId).toBe(mockPlayerId1); // Unchanged
            expect(updatedState.turnTimeRemaining).toBe(newTurnTime);
        });
    });

    describe('updateActiveParticipantCount', () => {
        it('should update the active participant count based on non-abandoned players', () => {
            // Arrange
            const mockSession = createMockSession();
            // Set one player as abandoned
            mockSession.participants[2].hasAbandoned = true;

            (orchestratorMock.updateSession as jest.Mock).mockImplementationOnce((channelId, updateFn) => {
                updateFn(mockSession);
                return true;
            });

            // Act
            const result = service.updateActiveParticipantCount(mockChannelId);

            // Assert
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));
            expect(mockSession.state.activeParticipantCount).toBe(2); // Only 2 active players now
        });
    });

    describe('updatePlayerCount', () => {
        it('should update the configured number of players', () => {
            // Arrange
            const newPlayerCount = 4;

            // Act
            const result = service.updatePlayerCount(mockChannelId, newPlayerCount);

            // Assert
            expect(result).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledWith(mockChannelId, expect.any(Function));

            // Test the callback function
            const updateFn = (orchestratorMock.updateSession as jest.Mock).mock.calls[0][1];
            const session = createMockSession();
            updateFn(session);
            expect(session.config.numberOfPlayers).toBe(newPlayerCount);
        });
    });

    describe('advanceToNextTurn', () => {
        it('should advance to the next player in sequence', () => {
            // Arrange
            const updateTurnStateSpy = jest.spyOn(service, 'updateTurnState');

            // Act
            const result = service.advanceToNextTurn(mockChannelId, mockTurnTime);

            // Assert
            expect(result).toBe(true);
            // Should advance from player 1 to player 2
            expect(updateTurnStateSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId2, mockTurnTime);
        });

        it('should loop back to the first player when at the end of the list', () => {
            // Arrange
            const mockSession = createMockSession();
            mockSession.state.currentTurnPlayerId = mockPlayerId3; // Last player

            (orchestratorMock.getSession as jest.Mock).mockReturnValueOnce(mockSession);
            const updateTurnStateSpy = jest.spyOn(service, 'updateTurnState');

            // Act
            const result = service.advanceToNextTurn(mockChannelId, mockTurnTime);

            // Assert
            expect(result).toBe(true);
            // Should loop back to player 1
            expect(updateTurnStateSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId1, mockTurnTime);
        });

        it('should skip abandoned players when advancing turns', () => {
            // Arrange
            const mockSession = createMockSession();
            mockSession.participants[1].hasAbandoned = true; // Player 2 abandoned

            (orchestratorMock.getSession as jest.Mock).mockReturnValueOnce(mockSession);
            const updateTurnStateSpy = jest.spyOn(service, 'updateTurnState');

            // Act
            const result = service.advanceToNextTurn(mockChannelId, mockTurnTime);

            // Assert
            expect(result).toBe(true);
            // Should skip player 2 and go to player 3
            expect(updateTurnStateSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId3, mockTurnTime);
        });

        it('should return false if the session does not exist', () => {
            // Arrange
            (orchestratorMock.getSession as jest.Mock).mockReturnValueOnce(null);

            // Act
            const result = service.advanceToNextTurn(mockChannelId, mockTurnTime);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if there are no active players', () => {
            // Arrange
            const mockSession = createMockSession();
            mockSession.participants.forEach((p) => (p.hasAbandoned = true)); // All players abandoned

            (orchestratorMock.getSession as jest.Mock).mockReturnValueOnce(mockSession);

            // Act
            const result = service.advanceToNextTurn(mockChannelId, mockTurnTime);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getSessionState', () => {
        it('should return the session from the orchestrator', () => {
            // Arrange
            const mockSession = createMockSession();
            (orchestratorMock.getSession as jest.Mock).mockReturnValueOnce(mockSession);

            // Act
            const result = service.getSessionState(mockChannelId);

            // Assert
            expect(result).toBe(mockSession);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should return null if the session does not exist', () => {
            // Arrange
            (orchestratorMock.getSession as jest.Mock).mockReturnValueOnce(null);

            // Act
            const result = service.getSessionState(mockChannelId);

            // Assert
            expect(result).toBeNull();
        });
    });

    // Admin/test smoke test
    describe('admin/test', () => {
        it('should allow managing the game state', () => {
            // A simple smoke test that exercises the main functionality
            const result1 = service.updateCurrentTurnPlayer(mockChannelId, mockPlayerId2);
            const result2 = service.advanceToNextTurn(mockChannelId, mockTurnTime);

            expect(result1).toBe(true);
            expect(result2).toBe(true);
            expect(orchestratorMock.updateSession).toHaveBeenCalledTimes(2);
        });
    });
});
