import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { WorldMap } from '@app/modules/live-session/models/world-map.model';
import { GameSize } from '@common/enums/game-size.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Subject } from 'rxjs';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

jest.mock('@app/common', () => ({
    Logger: {
        overrideLogger: jest.fn(),
        prototype: {
            debug: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        },
    },
}));

describe('LiveSessionOrchestrator', () => {
    let service: LiveSessionOrchestrator;
    let logger: jest.Mocked<Logger>;

    const mockSession: LiveSession = {
        roomId: 'room123',
        channelId: 'channel123',
        hostId: 'host123',
        participants: [
            { id: 'player1', name: 'Player 1', hasAbandoned: false },
            { id: 'player2', name: 'Player 2', hasAbandoned: false },
        ] as SessionParticipant[],
        state: {
            currentTurnPlayerId: 'player1',
            nextPlayerId: 'player2',
            turnTimeRemaining: 60,
            activeParticipantCount: 2,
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
        onGameEnd: new Subject<void>(),
        endGame: jest.fn(),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [LiveSessionOrchestrator],
        }).compile();

        service = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
        logger = (Logger as jest.MockedClass<typeof Logger>).mock.results[0].value;
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('addSession', () => {
        it('should add a session successfully', () => {
            const result = service.addSession(mockSession);

            expect(result).toBe(true);
            expect(service.hasSession(mockSession.roomId)).toBe(true);
            expect(logger.log).toHaveBeenCalledWith(`Adding new session with roomId ${mockSession.roomId}`);
        });

        it('should not add duplicate session', () => {
            service.addSession(mockSession);
            const result = service.addSession(mockSession);

            expect(result).toBe(false);
            expect(logger.warn).toHaveBeenCalledWith(`Session with roomId ${mockSession.roomId} already exists`);
        });
    });

    describe('removeSession', () => {
        it('should remove session successfully', () => {
            service.addSession(mockSession);
            const result = service.removeSession(mockSession.roomId);

            expect(result).toBe(true);
            expect(service.hasSession(mockSession.roomId)).toBe(false);
            expect(logger.log).toHaveBeenCalledWith(`Removed session with roomId ${mockSession.roomId}`);
        });

        it('should handle non-existent session removal', () => {
            const result = service.removeSession('nonexistent');

            expect(result).toBe(false);
            expect(logger.warn).toHaveBeenCalledWith('Attempted to remove non-existent session: nonexistent');
        });
    });

    describe('getSession', () => {
        it('should get session successfully', () => {
            service.addSession(mockSession);
            const session = service.getSession(mockSession.roomId);

            expect(session).toEqual(mockSession);
        });

        it('should return null for non-existent session', () => {
            const session = service.getSession('nonexistent');

            expect(session).toBeNull();
        });
    });

    describe('updateSession', () => {
        it('should update session successfully', () => {
            service.addSession(mockSession);
            const updatedState = {
                ...mockSession.state,
                turnTimeRemaining: 30,
            };
            const result = service.updateSession(mockSession.roomId, (session) => {
                session.state = updatedState;
            });

            expect(result).toBe(true);
            expect(service.getSession(mockSession.roomId)?.state).toEqual(updatedState);
            expect(logger.log).toHaveBeenCalledWith(`Updated session with roomId ${mockSession.roomId}`);
        });

        it('should handle non-existent session update', () => {
            const result = service.updateSession('nonexistent', (session) => {
                // Test update on non-existent session
                session.state.turnTimeRemaining = 30;
            });

            expect(result).toBe(false);
            expect(logger.warn).toHaveBeenCalledWith('Cannot update session: No session found with roomId nonexistent');
        });

        it('should handle updater function errors', () => {
            service.addSession(mockSession);
            const result = service.updateSession(mockSession.roomId, () => {
                throw new Error('Test error');
            });

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalledWith(`Error updating session ${mockSession.roomId}: Test error`);
        });

        it('should handle session state updates', () => {
            service.addSession(mockSession);
            const result = service.updateSession(mockSession.roomId, (session) => {
                session.state.turnTimeRemaining = 0;
                session.state.nextPlayerId = 'player3';
            });

            expect(result).toBe(true);
            const updatedSession = service.getSession(mockSession.roomId);
            expect(updatedSession?.state.turnTimeRemaining).toBe(0);
            expect(updatedSession?.state.nextPlayerId).toBe('player3');
        });
    });

    describe('isPlayerInSession', () => {
        it('should return true for player in session', () => {
            service.addSession(mockSession);
            const result = service.isPlayerInSession(mockSession.roomId, 'player1');

            expect(result).toBe(true);
        });

        it('should return false for player not in session', () => {
            service.addSession(mockSession);
            const result = service.isPlayerInSession(mockSession.roomId, 'nonexistent');

            expect(result).toBe(false);
        });

        it('should return false for non-existent session', () => {
            const result = service.isPlayerInSession('nonexistent', 'player1');

            expect(result).toBe(false);
        });
    });

    describe('getAllSessions', () => {
        it('should return all sessions', () => {
            service.addSession(mockSession);
            const sessions = service.getAllSessions();

            expect(Object.keys(sessions)).toHaveLength(1);
            expect(sessions[mockSession.roomId]).toEqual(mockSession);
        });

        it('should return empty registry when no sessions exist', () => {
            const sessions = service.getAllSessions();

            expect(Object.keys(sessions)).toHaveLength(0);
        });
    });

    describe('getSessionCount', () => {
        it('should return correct session count', () => {
            expect(service.getSessionCount()).toBe(0);

            service.addSession(mockSession);
            expect(service.getSessionCount()).toBe(1);

            service.removeSession(mockSession.roomId);
            expect(service.getSessionCount()).toBe(0);
        });
    });

    describe('hasSession', () => {
        it('should return true when session exists', () => {
            service.addSession(mockSession);
            expect(service.hasSession(mockSession.roomId)).toBe(true);
        });

        it('should return false when session does not exist', () => {
            expect(service.hasSession('nonexistent')).toBe(false);
        });
    });

    describe('session lifecycle', () => {
        it('should handle game end event', (done) => {
            service.addSession(mockSession);
            const session = service.getSession(mockSession.roomId);

            session?.onGameEnd.subscribe(() => {
                expect(service.hasSession(mockSession.roomId)).toBe(true);
                done();
            });

            session?.onGameEnd.next();
        });

        it('should call endGame function', () => {
            service.addSession(mockSession);
            const session = service.getSession(mockSession.roomId);

            session?.endGame();
            expect(mockSession.endGame).toHaveBeenCalled();
        });
    });
});
