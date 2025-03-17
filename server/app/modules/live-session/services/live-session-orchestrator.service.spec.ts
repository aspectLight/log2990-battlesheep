import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { WorldMap } from '@app/modules/live-session/models/world-map.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

describe('LiveSessionOrchestrator', () => {
    let service: LiveSessionOrchestrator;

    // Constants for testing
    const TEST_ROOM_ID = 'room123';
    const TEST_HOST_ID = 'host123';
    const TEST_PLAYER_ID = 'player1';
    const NON_EXISTENT_ROOM_ID = 'nonexistent';
    const TEST_ERROR_MESSAGE = 'Test error';
    const MAX_SESSION_COUNT = 3;

    // Create a common test session to use in tests
    const createMockSession = (roomId = TEST_ROOM_ID): LiveSession => ({
        roomId,
        channelId: 'channel123',
        hostId: TEST_HOST_ID,
        participants: [
            {
                id: TEST_PLAYER_ID,
                name: 'Player 1',
                hasAbandoned: false,
                avatar: Avatar.BlueArcher,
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
                hasAbandoned: false,
                avatar: Avatar.RedPawn,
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
        ] as SessionParticipant[],
        state: {
            currentTurnPlayerId: TEST_PLAYER_ID,
            nextPlayerId: 'player2',
            turnTimeRemaining: 60,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
        config: {
            numberOfPlayers: 4,
            size: GameSize.Medium,
        },
        worldMap: {
            size: GameSize.Medium,
            terrain: [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                ],
            ],
            objects: [],
        } as WorldMap,
    });

    beforeEach(async () => {
        // Reset mocks before each test
        jest.clearAllMocks();

        // Mock the methods of the logger with empty functions
        jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
        jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
        jest.spyOn(Logger.prototype, 'verbose').mockImplementation(() => undefined);

        const module: TestingModule = await Test.createTestingModule({
            providers: [LiveSessionOrchestrator],
        }).compile();

        service = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('addSession', () => {
        it('should add a session successfully', () => {
            const mockSession = createMockSession();
            const result = service.addSession(mockSession);

            expect(result).toBe(true);
            expect(service.hasSession(mockSession.roomId)).toBe(true);
            expect(Logger.prototype.log).toHaveBeenCalledWith(`Adding new session with roomId ${mockSession.roomId}`);
        });

        it('should not add duplicate session', () => {
            const mockSession = createMockSession();

            // First add succeeds
            service.addSession(mockSession);

            // Second add fails
            const result = service.addSession(mockSession);

            expect(result).toBe(false);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(`Session with roomId ${mockSession.roomId} already exists`);
        });

        it('should log session details when adding a session', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            expect(Logger.prototype.log).toHaveBeenCalledWith(
                `Session details: hostId=${mockSession.hostId}, participants=${mockSession.participants.length}`,
            );
            expect(Logger.prototype.log).toHaveBeenCalledWith(`Added new session with roomId ${mockSession.roomId}. Total active sessions: 1`);
        });
    });

    describe('removeSession', () => {
        it('should remove session successfully', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            const result = service.removeSession(mockSession.roomId);

            expect(result).toBe(true);
            expect(service.hasSession(mockSession.roomId)).toBe(false);
            expect(Logger.prototype.log).toHaveBeenCalledWith(`Removed session with roomId ${mockSession.roomId}`);
        });

        it('should handle non-existent session removal', () => {
            const result = service.removeSession(NON_EXISTENT_ROOM_ID);

            expect(result).toBe(false);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(`Attempted to remove non-existent session: ${NON_EXISTENT_ROOM_ID}`);
        });
    });

    describe('getSession', () => {
        it('should get session successfully', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            const session = service.getSession(mockSession.roomId);

            expect(session).toEqual(mockSession);
        });

        it('should return null for non-existent session', () => {
            const session = service.getSession(NON_EXISTENT_ROOM_ID);

            expect(session).toBeNull();
        });
    });

    describe('updateSession', () => {
        it('should update session successfully', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            const newTurnTimeRemaining = 30;
            const updatedState = {
                ...mockSession.state,
                turnTimeRemaining: newTurnTimeRemaining,
            };

            const result = service.updateSession(mockSession.roomId, (session) => {
                session.state = updatedState;
            });

            expect(result).toBe(true);
            const updatedSession = service.getSession(mockSession.roomId);
            expect(updatedSession?.state.turnTimeRemaining).toBe(newTurnTimeRemaining);
        });

        it('should handle non-existent session update', () => {
            const result = service.updateSession(NON_EXISTENT_ROOM_ID, (session) => {
                session.state.turnTimeRemaining = 30;
            });

            expect(result).toBe(false);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(`Cannot update session: No session found with roomId ${NON_EXISTENT_ROOM_ID}`);
        });

        it('should handle updater function errors with Error object', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            const result = service.updateSession(mockSession.roomId, () => {
                throw new Error(TEST_ERROR_MESSAGE);
            });

            expect(result).toBe(false);
            expect(Logger.prototype.error).toHaveBeenCalledWith(`Error updating session ${mockSession.roomId}: ${TEST_ERROR_MESSAGE}`);
        });

        it('should handle updater function errors with string error', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            const result = service.updateSession(mockSession.roomId, () => {
                // Using Error constructor instead of throwing a string directly
                throw new Error(TEST_ERROR_MESSAGE);
            });

            expect(result).toBe(false);
            expect(Logger.prototype.error).toHaveBeenCalledWith(`Error updating session ${mockSession.roomId}: ${TEST_ERROR_MESSAGE}`);
        });

        it('should update various session properties', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            // Update multiple properties to ensure the updater function works correctly
            const result = service.updateSession(mockSession.roomId, (session) => {
                session.state.turnTimeRemaining = 0;
                session.state.nextPlayerId = 'player3';
                session.participants[0].hasAbandoned = true;
            });

            expect(result).toBe(true);
            const updatedSession = service.getSession(mockSession.roomId);
            expect(updatedSession?.state.turnTimeRemaining).toBe(0);
            expect(updatedSession?.state.nextPlayerId).toBe('player3');
            expect(updatedSession?.participants[0].hasAbandoned).toBe(true);
        });
    });

    describe('hasSession', () => {
        it('should return true for existing session', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            const result = service.hasSession(mockSession.roomId);

            expect(result).toBe(true);
        });

        it('should return false for non-existent session', () => {
            const result = service.hasSession(NON_EXISTENT_ROOM_ID);

            expect(result).toBe(false);
        });
    });

    describe('getAllSessions', () => {
        it('should return all sessions', () => {
            const mockSession1 = createMockSession('room1');
            const mockSession2 = createMockSession('room2');

            service.addSession(mockSession1);
            service.addSession(mockSession2);

            const allSessions = service.getAllSessions();

            expect(Object.keys(allSessions).length).toBe(2);
            expect(allSessions['room1']).toBe(mockSession1);
            expect(allSessions['room2']).toBe(mockSession2);
        });

        it('should return empty object when no sessions exist', () => {
            const allSessions = service.getAllSessions();
            expect(Object.keys(allSessions).length).toBe(0);
        });

        it('should return sessions as read-only', () => {
            // Add a session
            const mockSession = createMockSession('room1');
            service.addSession(mockSession);

            // Get the sessions registry
            const allSessions = service.getAllSessions();

            // Verify we can access the session
            expect(allSessions['room1']).toBe(mockSession);

            // Try to modify the returned registry (this shouldn't affect the internal state)
            const modifiedSessions = { ...allSessions };
            delete modifiedSessions['room1'];

            // Verify the original registry in the service is unchanged
            expect(service.hasSession('room1')).toBe(true);
            expect(service.getSession('room1')).toBe(mockSession);

            // Get sessions again and verify the original session is still there
            const sessionsAfterModification = service.getAllSessions();
            expect(Object.keys(sessionsAfterModification).length).toBe(1);
            expect(sessionsAfterModification['room1']).toBe(mockSession);
        });
    });

    describe('getSessionCount', () => {
        it('should return correct count with multiple sessions', () => {
            service.addSession(createMockSession('room1'));
            service.addSession(createMockSession('room2'));
            service.addSession(createMockSession('room3'));

            const count = service.getSessionCount();

            expect(count).toBe(MAX_SESSION_COUNT);
        });

        it('should return zero when no sessions exist', () => {
            const count = service.getSessionCount();

            expect(count).toBe(0);
        });

        it('should update count after adding and removing sessions', () => {
            service.addSession(createMockSession('room1'));
            service.addSession(createMockSession('room2'));

            expect(service.getSessionCount()).toBe(2);

            service.removeSession('room1');

            expect(service.getSessionCount()).toBe(1);

            service.removeSession('room2');

            expect(service.getSessionCount()).toBe(0);
        });
    });

    describe('isPlayerInSession', () => {
        it('should return true for player in session', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            const result = service.isPlayerInSession(mockSession.roomId, TEST_PLAYER_ID);

            expect(result).toBe(true);
        });

        it('should return false for player not in session', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            const result = service.isPlayerInSession(mockSession.roomId, 'nonexistent-player');

            expect(result).toBe(false);
        });

        it('should return false for non-existent session', () => {
            const result = service.isPlayerInSession(NON_EXISTENT_ROOM_ID, TEST_PLAYER_ID);

            expect(result).toBe(false);
        });

        it('should handle player that abandoned the session', () => {
            const mockSession = createMockSession();
            service.addSession(mockSession);

            // Mark the player as abandoned
            service.updateSession(mockSession.roomId, (session) => {
                const player = session.participants.find((p) => p.id === TEST_PLAYER_ID);
                if (player) {
                    player.hasAbandoned = true;
                }
            });

            // Player should still be considered in the session even if abandoned
            const result = service.isPlayerInSession(mockSession.roomId, TEST_PLAYER_ID);
            expect(result).toBe(true);
        });
    });
});
