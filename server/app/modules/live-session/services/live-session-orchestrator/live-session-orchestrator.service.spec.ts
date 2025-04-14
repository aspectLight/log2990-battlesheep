/* eslint-disable @typescript-eslint/no-explicit-any */
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { WorldMap } from '@app/modules/live-session/models/world-map.model';
import { GameSize } from '@common/enums/game-size.enum';
import { TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

describe('LiveSessionOrchestrator', () => {
    let service: LiveSessionOrchestrator;

    const TEST_ROOM_ID = 'room123';
    const TEST_HOST_ID = 'host123';
    const TEST_PLAYER_ID = 'player1';
    const NON_EXISTENT_ROOM_ID = 'nonexistent';
    const TEST_ERROR_MESSAGE = 'Test error';

    const createMockSession = (roomId = TEST_ROOM_ID): LiveSession => ({
        roomId,
        channelId: 'channel123',
        hostId: TEST_HOST_ID,
        participants: [
            { id: TEST_PLAYER_ID, name: 'Player 1', hasAbandoned: false } as SessionParticipant,
            { id: 'player2', name: 'Player 2', hasAbandoned: false } as SessionParticipant,
        ],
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
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [LiveSessionOrchestrator],
        }).compile();

        service = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('addSession', () => {
        it('should add a session successfully', () => {
            // Arrange
            const mockSession = createMockSession();

            // Act
            const result = service.addSession(mockSession);

            // Assert
            expect(result).toBe(true);
            expect(service.hasSession(mockSession.roomId)).toBe(true);
        });

        it('should not add duplicate session', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            // Act
            const result = service.addSession(mockSession);

            // Assert
            expect(result).toBe(false);
        });

        it('should handle errors during addition', () => {
            // Arrange
            jest.spyOn(service as any, 'executeAddSession').mockImplementation(() => {
                throw new Error(TEST_ERROR_MESSAGE);
            });

            // Act
            const result = service.addSession({} as LiveSession);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('removeSession', () => {
        it('should remove session successfully', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            // Act
            const result = service.removeSession(mockSession.roomId);

            // Assert
            expect(result).toBe(true);
            expect(service.hasSession(mockSession.roomId)).toBe(false);
        });

        it('should handle non-existent session removal', () => {
            // Act
            const result = service.removeSession(NON_EXISTENT_ROOM_ID);

            // Assert
            expect(result).toBe(false);
        });

        it('should handle errors during removal', () => {
            // Arrange
            jest.spyOn(service as any, 'executeRemoveSession').mockImplementation(() => {
                throw new Error(TEST_ERROR_MESSAGE);
            });

            // Act
            const result = service.removeSession(TEST_ROOM_ID);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getSession', () => {
        it('should get session successfully', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            // Act
            const session = service.getSession(mockSession.roomId);

            // Assert
            expect(session).toEqual(mockSession);
        });

        it('should return null for non-existent session', () => {
            // Act
            const session = service.getSession(NON_EXISTENT_ROOM_ID);

            // Assert
            expect(session).toBeNull();
        });
    });

    describe('updateSession', () => {
        it('should update session successfully', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            const newTurnTimeRemaining = 30;

            // Act
            const result = service.updateSession(mockSession.roomId, (session) => {
                session.state.turnTimeRemaining = newTurnTimeRemaining;
            });

            // Assert
            expect(result).toBe(true);
            const updatedSession = service.getSession(mockSession.roomId);
            expect(updatedSession?.state.turnTimeRemaining).toBe(newTurnTimeRemaining);
        });

        it('should handle non-existent session update', () => {
            // Act
            const result = service.updateSession(NON_EXISTENT_ROOM_ID, (session) => {
                session.state.turnTimeRemaining = 30;
            });

            // Assert
            expect(result).toBe(false);
        });

        it('should handle updater function errors', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            // Act
            const result = service.updateSession(mockSession.roomId, () => {
                throw new Error(TEST_ERROR_MESSAGE);
            });

            // Assert
            expect(result).toBe(false);
        });

        it('should handle errors in executeUpdateSession', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            jest.spyOn(service as any, 'executeUpdateSession').mockImplementation(() => {
                throw new Error(TEST_ERROR_MESSAGE);
            });

            // Act
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const result = service.updateSession(mockSession.roomId, () => {});

            // Assert
            expect(result).toBe(false);
        });

        it('should update various session properties', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            // Act
            const result = service.updateSession(mockSession.roomId, (session) => {
                session.state.turnTimeRemaining = 0;
                session.state.nextPlayerId = 'player3';
                session.participants[0].hasAbandoned = true;
            });

            // Assert
            expect(result).toBe(true);
            const updatedSession = service.getSession(mockSession.roomId);
            expect(updatedSession?.state.turnTimeRemaining).toBe(0);
            expect(updatedSession?.state.nextPlayerId).toBe('player3');
            expect(updatedSession?.participants[0].hasAbandoned).toBe(true);
        });
    });

    describe('hasSession', () => {
        it('should return true for existing session', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            // Act
            const result = service.hasSession(mockSession.roomId);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false for non-existent session', () => {
            // Act
            const result = service.hasSession(NON_EXISTENT_ROOM_ID);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getAllSessions', () => {
        it('should return all sessions', () => {
            // Arrange
            const mockSession1 = createMockSession('room1');
            const mockSession2 = createMockSession('room2');

            service.addSession(mockSession1);
            service.addSession(mockSession2);

            // Act
            const allSessions = service.getAllSessions();

            // Assert
            expect(Object.keys(allSessions).length).toBe(2);
            expect(allSessions['room1']).toBe(mockSession1);
            expect(allSessions['room2']).toBe(mockSession2);
        });

        it('should return empty object when no sessions exist', () => {
            // Act
            const allSessions = service.getAllSessions();

            // Assert
            expect(Object.keys(allSessions).length).toBe(0);
        });

        it('should return sessions as read-only', () => {
            // Arrange
            const mockSession = createMockSession('room1');
            service.addSession(mockSession);

            // Act
            const allSessions = service.getAllSessions();
            expect(allSessions['room1']).toBe(mockSession);

            const modifiedSessions = { ...allSessions };
            delete modifiedSessions['room1'];

            // Assert
            expect(service.hasSession('room1')).toBe(true);
            expect(service.getSession('room1')).toBe(mockSession);
        });
    });

    describe('getSessionCount', () => {
        it('should return correct count with multiple sessions', () => {
            // Arrange
            service.addSession(createMockSession('room1'));
            service.addSession(createMockSession('room2'));
            service.addSession(createMockSession('room3'));

            // Act
            const count = service.getSessionCount();

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(count).toBe(3);
        });

        it('should return zero when no sessions exist', () => {
            // Act
            const count = service.getSessionCount();

            // Assert
            expect(count).toBe(0);
        });

        it('should update count after adding and removing sessions', () => {
            // Arrange
            service.addSession(createMockSession('room1'));
            service.addSession(createMockSession('room2'));

            // Act & Assert
            expect(service.getSessionCount()).toBe(2);

            service.removeSession('room1');
            expect(service.getSessionCount()).toBe(1);

            service.removeSession('room2');
            expect(service.getSessionCount()).toBe(0);
        });
    });

    describe('isPlayerInSession', () => {
        it('should return true for player in session', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            // Act
            const result = service.isPlayerInSession(mockSession.roomId, TEST_PLAYER_ID);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false for player not in session', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            // Act
            const result = service.isPlayerInSession(mockSession.roomId, 'nonexistent-player');

            // Assert
            expect(result).toBe(false);
        });

        it('should return false for non-existent session', () => {
            // Act
            const result = service.isPlayerInSession(NON_EXISTENT_ROOM_ID, TEST_PLAYER_ID);

            // Assert
            expect(result).toBe(false);
        });

        it('should handle player that abandoned the session', () => {
            // Arrange
            const mockSession = createMockSession();
            service.addSession(mockSession);

            service.updateSession(mockSession.roomId, (session) => {
                const player = session.participants.find((p) => p.id === TEST_PLAYER_ID);
                if (player) {
                    player.hasAbandoned = true;
                }
            });

            // Act
            const result = service.isPlayerInSession(mockSession.roomId, TEST_PLAYER_ID);

            // Assert
            expect(result).toBe(true);
        });
    });

    // Admin/test smoke test
    describe('admin/test', () => {
        it('should perform basic session operations', () => {
            // Arrange
            const mockSession = createMockSession();

            // Act - Add session
            const addResult = service.addSession(mockSession);

            // Assert
            expect(addResult).toBe(true);
            expect(service.hasSession(mockSession.roomId)).toBe(true);
            expect(service.getSessionCount()).toBe(1);

            // Act - Get session
            const retrievedSession = service.getSession(mockSession.roomId);

            // Assert
            expect(retrievedSession).toBe(mockSession);

            // Act - Remove session
            const removeResult = service.removeSession(mockSession.roomId);

            // Assert
            expect(removeResult).toBe(true);
            expect(service.hasSession(mockSession.roomId)).toBe(false);
            expect(service.getSessionCount()).toBe(0);
        });
    });
});
