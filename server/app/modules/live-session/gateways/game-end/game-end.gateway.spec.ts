/* eslint-disable max-lines */
import { GameStateEventType, PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition.service';
import { GameEndReason, GameSocketEvent } from '@common/dtos/game-event.dto';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { GameEndGateway } from './game-end.gateway';

// Mock interfaces for testing
interface MockSocket {
    id: string;
    leave: jest.Mock;
}

interface MockRoom {
    fetchSockets: jest.Mock<Promise<MockSocket[]>>;
}

// Mock event types to match required interface shapes
interface MockGameEndedEvent {
    type: GameStateEventType.GameEnded;
    channelId: string;
}

interface MockPlayerAbandonedEvent {
    channelId: string;
    playerId: string;
    isCurrentTurnPlayer: boolean;
    type: PlayerAbandonmentType.PlayerAbandoned;
}

// Event handler type definitions
type PlayerAbandonedHandlerType = (event: MockPlayerAbandonedEvent) => void;
type GameEndedHandlerType = (event: MockGameEndedEvent) => void;

// Constants for testing
const ASYNC_TIMEOUT_MS = 300;

describe('GameEndGateway', () => {
    let gateway: GameEndGateway;
    let eventBus: jest.Mocked<EventBusService>;
    let sessionOrchestrator: jest.Mocked<LiveSessionOrchestrator>;
    let sessionTransitionService: jest.Mocked<SessionTransitionService>;
    let server: jest.Mocked<Server>;

    // Mock event subscription
    const mockSubscription = { unsubscribe: jest.fn() };

    // Store event handlers for testing
    let playerAbandonedHandler: PlayerAbandonedHandlerType;
    let gameEndedHandler: GameEndedHandlerType;

    beforeEach(async () => {
        jest.clearAllMocks();

        // Create mocks for dependencies
        eventBus = {
            on: jest.fn().mockReturnValue(mockSubscription),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        // Setup mock event handlers
        eventBus.on.mockImplementation((eventType, handler) => {
            if (eventType === PlayerAbandonmentType.PlayerAbandoned) {
                playerAbandonedHandler = handler as PlayerAbandonedHandlerType;
            } else if (eventType === GameStateEventType.GameEnded) {
                gameEndedHandler = handler as GameEndedHandlerType;
            }
            return mockSubscription;
        });

        sessionOrchestrator = {
            getSession: jest.fn(),
        } as unknown as jest.Mocked<LiveSessionOrchestrator>;

        sessionTransitionService = {
            cleanupAfterGameEnd: jest.fn(),
        } as unknown as jest.Mocked<SessionTransitionService>;

        server = {
            to: jest.fn().mockReturnThis(),
            in: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameEndGateway,
                { provide: EventBusService, useValue: eventBus },
                { provide: LiveSessionOrchestrator, useValue: sessionOrchestrator },
                { provide: SessionTransitionService, useValue: sessionTransitionService },
            ],
        }).compile();

        gateway = module.get<GameEndGateway>(GameEndGateway);
        // Set server property manually as it's usually set by WebSocketGateway decorator
        (gateway as any).server = server;
        // Replace logger with a mock to avoid console output during tests
        (gateway as any).logger = { log: jest.fn(), error: jest.fn(), debug: jest.fn(), warn: jest.fn() };

        // Initialize the gateway to set up event handlers
        gateway.onModuleInit();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('onModuleInit', () => {
        it('should set up event listeners successfully', () => {
            // Verify event subscriptions are set up
            expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), 'game-end-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.any(Function), 'game-end-gateway');
            expect((gateway as any).logger.log).toHaveBeenCalledWith('Game end event listeners set up successfully');
        });

        it('should handle errors during initialization', () => {
            // Clear previous calls
            jest.clearAllMocks();

            // Force an error during initialization
            eventBus.on.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            gateway.onModuleInit();

            // Verify error handling
            expect((gateway as any).logger.error).toHaveBeenCalledWith(expect.stringContaining('Failed to initialize game end event listeners'));
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up event listeners and active rooms', () => {
            // Add a mock room to active rooms
            (gateway as any).activeRooms.add('test-room');

            // Setup spy on private method
            jest.spyOn(gateway as any, 'performGameEndCleanup');

            gateway.onModuleDestroy();

            // Verify cleanup
            expect(mockSubscription.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('game-end-gateway');
            expect((gateway as any).logger.log).toHaveBeenCalledWith('Game end gateway cleaned up successfully');
        });

        it('should handle errors during cleanup', () => {
            // Force an error during cleanup
            eventBus.unsubscribeAll.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            gateway.onModuleDestroy();

            // Verify error handling
            expect((gateway as any).logger.error).toHaveBeenCalledWith('Error cleaning up event listeners: Test error');
        });

        it('should handle errors during gateway cleanup', () => {
            // Force a different type of error
            jest.spyOn(gateway as any, 'cleanupEventListeners').mockImplementation(() => {
                // This runs successfully
            });

            jest.spyOn(gateway as any, 'cleanupAllRooms').mockImplementation(() => {
                throw new Error('Cleanup rooms error');
            });

            gateway.onModuleDestroy();

            // Verify error handling
            expect((gateway as any).logger.error).toHaveBeenCalledWith('Error during game end gateway cleanup: Cleanup rooms error');
        });
    });

    describe('afterInit', () => {
        it('should log initialization', () => {
            gateway.afterInit();
            expect((gateway as any).logger.log).toHaveBeenCalledWith('Game End Gateway initialized');
        });
    });

    describe('handleGameEndByCombat', () => {
        it('should emit game ended event with combat domination reason', () => {
            const context = {
                channelId: 'test-channel',
                winnerId: 'player-1',
                reason: GameEndReason.CombatDomination,
            };

            gateway.handleGameEndByCombat(context);

            // Verify game ended event emission
            expect(server.to).toHaveBeenCalledWith('test-channel');
            expect(server.emit).toHaveBeenCalledWith(
                GameSocketEvent.GameEnded,
                expect.objectContaining({
                    channelId: 'test-channel',
                    winnerId: 'player-1',
                    reason: GameEndReason.CombatDomination,
                }),
            );

            // Verify notification of game ended
            expect(eventBus.emit).toHaveBeenCalledWith(
                GameStateEventType.GameEnded,
                expect.objectContaining({
                    channelId: 'test-channel',
                }),
            );

            // Verify room is added to active rooms
            expect((gateway as any).activeRooms.has('test-channel')).toBeTruthy();
        });

        it('should handle errors during game end by combat', () => {
            const context = {
                channelId: 'test-channel',
                winnerId: 'player-1',
                reason: GameEndReason.CombatDomination,
            };

            // Force an error during server.to
            server.to.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            gateway.handleGameEndByCombat(context);

            // Verify error handling
            expect((gateway as any).logger.error).toHaveBeenCalledWith('Error emitting game ended event for channel test-channel: Test error');
        });

        it('should handle errors during notification', () => {
            const context = {
                channelId: 'test-channel',
                winnerId: 'player-1',
                reason: GameEndReason.CombatDomination,
            };

            // Make emitGameEnded succeed but notifyGameEnded fail
            jest.spyOn(gateway as any, 'emitGameEnded').mockImplementation(() => {
                // This runs successfully
            });

            jest.spyOn(gateway as any, 'notifyGameEnded').mockImplementation(() => {
                throw new Error('Notification error');
            });

            gateway.handleGameEndByCombat(context);

            // Verify error handling
            expect((gateway as any).logger.error).toHaveBeenCalledWith(
                'Error handling game end by combat for session test-channel: Notification error',
            );
        });
    });

    describe('handlePlayerAbandonedEvent', () => {
        const playerAbandonedEvent: MockPlayerAbandonedEvent = {
            channelId: 'test-channel',
            playerId: 'player-1',
            isCurrentTurnPlayer: true,
            type: PlayerAbandonmentType.PlayerAbandoned,
        };

        it('should handle last player remaining and declare winner', () => {
            // Set up session with one active player and one abandoned player
            const mockSession = {
                channelId: 'test-channel',
                roomId: 'test-channel',
                hostId: 'host-1',
                config: { size: 'small', numberOfPlayers: 2 },
                state: {
                    currentTurnPlayerId: 'player-1',
                    nextPlayerId: null,
                    turnTimeRemaining: 30,
                    activeParticipantCount: 1,
                    debugModeEnabled: false,
                },
                participants: [
                    { id: 'player-1', hasAbandoned: false },
                    { id: 'player-2', hasAbandoned: true },
                ],
                worldMap: { size: 'small', terrain: [], objects: [] },
            } as unknown as LiveSession;

            sessionOrchestrator.getSession.mockReturnValue(mockSession);

            // Call the handler directly
            playerAbandonedHandler(playerAbandonedEvent);

            // Verify game ended event emission for last player
            expect(server.to).toHaveBeenCalledWith('test-channel');
            expect(server.emit).toHaveBeenCalledWith(
                GameSocketEvent.GameEnded,
                expect.objectContaining({
                    channelId: 'test-channel',
                    winnerId: 'player-1',
                    reason: GameEndReason.DefaultWin,
                }),
            );

            // Verify notification of game ended
            expect(eventBus.emit).toHaveBeenCalledWith(
                GameStateEventType.GameEnded,
                expect.objectContaining({
                    channelId: 'test-channel',
                }),
            );
        });

        it('should do nothing if session is not found', () => {
            sessionOrchestrator.getSession.mockReturnValue(null);

            // Call the handler directly
            playerAbandonedHandler(playerAbandonedEvent);

            // Verify no game ended events were emitted
            expect(server.emit).not.toHaveBeenCalled();
            expect(eventBus.emit).not.toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.anything());
        });

        it('should do nothing if multiple active players remain', () => {
            // Set up session with multiple active players
            const mockSession = {
                channelId: 'test-channel',
                roomId: 'test-channel',
                hostId: 'host-1',
                config: { size: 'small', numberOfPlayers: 3 },
                state: {
                    currentTurnPlayerId: 'player-1',
                    nextPlayerId: 'player-2',
                    turnTimeRemaining: 30,
                    activeParticipantCount: 2,
                    debugModeEnabled: false,
                },
                participants: [
                    { id: 'player-1', hasAbandoned: false },
                    { id: 'player-2', hasAbandoned: false },
                    { id: 'player-3', hasAbandoned: true },
                ],
                worldMap: { size: 'small', terrain: [], objects: [] },
            } as unknown as LiveSession;

            sessionOrchestrator.getSession.mockReturnValue(mockSession);

            // Call the handler directly
            playerAbandonedHandler(playerAbandonedEvent);

            // Verify no game ended events were emitted
            expect(server.emit).not.toHaveBeenCalledWith(GameSocketEvent.GameEnded, expect.anything());
            expect(eventBus.emit).not.toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.anything());
        });

        it('should handle errors during player abandoned event processing', () => {
            // Force an error during session retrieval
            sessionOrchestrator.getSession.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            // Call the handler directly
            playerAbandonedHandler(playerAbandonedEvent);

            // Verify error handling
            expect((gateway as any).logger.error).toHaveBeenCalledWith(expect.stringContaining('Error checking last player remaining for channel'));
        });
    });

    describe('handleGameEndedEvent', () => {
        const gameEndedEvent: MockGameEndedEvent = {
            channelId: 'test-channel',
            type: GameStateEventType.GameEnded,
        };

        it('should perform comprehensive cleanup when game ends', async () => {
            // Mock socket cleanup
            const mockSocket1 = { id: 'socket-1', leave: jest.fn() };
            const mockSocket2 = { id: 'socket-2', leave: jest.fn() };
            const mockRoom = {
                fetchSockets: jest.fn().mockResolvedValue([mockSocket1, mockSocket2]),
            } as MockRoom;

            server.in.mockReturnValue(mockRoom as any);

            // Call the handler directly
            gameEndedHandler(gameEndedEvent);

            // Wait for async operations to complete
            await new Promise((resolve) => setTimeout(resolve, ASYNC_TIMEOUT_MS));

            // Verify session cleanup
            expect(sessionTransitionService.cleanupAfterGameEnd).toHaveBeenCalledWith('test-channel');
        });

        it('should handle errors during game ended event processing', () => {
            // Force an error during timer stop
            eventBus.emit.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            // Call the handler directly
            gameEndedHandler(gameEndedEvent);

            // Verify error handling
            expect((gateway as any).logger.error).toHaveBeenCalledWith('Error during game end cleanup for channel test-channel: Test error');
        });
    });

    describe('internal methods', () => {
        it('should cleanup all sockets in a room', async () => {
            // Setup mock sockets
            const mockSocket1 = { id: 'socket-1', leave: jest.fn() };
            const mockSocket2 = { id: 'socket-2', leave: jest.fn() };
            const mockRoom = { fetchSockets: jest.fn().mockResolvedValue([mockSocket1, mockSocket2]) } as MockRoom;
            server.in.mockReturnValue(mockRoom as any);

            // Call the private method using type casting
            const result = await (gateway as any).cleanupRoomSockets('test-channel');

            // Verify socket cleanup
            expect(mockSocket1.leave).toHaveBeenCalledWith('test-channel');
            expect(mockSocket2.leave).toHaveBeenCalledWith('test-channel');
            expect(result).toEqual({ success: true });
        });

        it('should handle errors during socket cleanup', async () => {
            // Mock socket cleanup error
            const mockRoom = { fetchSockets: jest.fn().mockRejectedValue(new Error('Socket cleanup error')) } as MockRoom;
            server.in.mockReturnValue(mockRoom as any);

            // Call the private method
            const result = await (gateway as any).cleanupRoomSockets('test-channel');

            // Verify error result
            expect(result).toEqual({ success: false, error: expect.any(Error) });
        });

        it('should log errors during socket cleanup', async () => {
            // Setup mock for the logger
            const errorLogSpy = jest.spyOn((gateway as any).logger, 'error');

            // Mock socket cleanup error
            const mockRoom = { fetchSockets: jest.fn().mockRejectedValue(new Error('Socket cleanup error')) } as MockRoom;
            server.in.mockReturnValue(mockRoom as any);

            // Setup mocks for performGameEndCleanup to directly call our catch handler
            const promise = Promise.reject(new Error('Socket cleanup error'));
            jest.spyOn(gateway as any, 'cleanupRoomSockets').mockReturnValue(promise);

            // Call the method that uses the promise catch handler
            (gateway as any).performGameEndCleanup('test-channel');

            // Wait for promises to resolve/reject
            await new Promise((resolve) => setTimeout(resolve, ASYNC_TIMEOUT_MS));

            // Verify error is logged
            expect(errorLogSpy).toHaveBeenCalledWith('Error cleaning up sockets for channel test-channel: Socket cleanup error');
        });

        it('should cleanup all active rooms', () => {
            // Add mock rooms to active rooms
            (gateway as any).activeRooms.add('room-1');
            (gateway as any).activeRooms.add('room-2');

            // Setup spies on private methods
            const performGameEndCleanupSpy = jest.spyOn(gateway as any, 'performGameEndCleanup');

            // Call the private method
            (gateway as any).cleanupAllRooms();

            // Verify cleanup for each room
            expect(performGameEndCleanupSpy).toHaveBeenCalledWith('room-1');
            expect(performGameEndCleanupSpy).toHaveBeenCalledWith('room-2');
            expect((gateway as any).activeRooms.size).toBe(0);
        });

        it('should handle errors during room cleanup', () => {
            // Add mock room to active rooms
            (gateway as any).activeRooms.add('room-1');

            // Setup spy to throw error
            jest.spyOn(gateway as any, 'performGameEndCleanup').mockImplementation(() => {
                throw new Error('Cleanup error');
            });

            // Call the private method
            (gateway as any).cleanupAllRooms();

            // Verify error handling
            expect((gateway as any).logger.error).toHaveBeenCalledWith(expect.stringContaining('Error cleaning up all rooms'));
        });

        it('should handle errors without a stack trace', () => {
            // Call the private handleError method with a non-Error object
            const nonError = 'string error';
            (gateway as any).handleError('Test error message', nonError);

            // Verify error logging without stack trace
            expect((gateway as any).logger.error).toHaveBeenCalledWith('Test error message: Unknown error');
            expect((gateway as any).logger.error).toHaveBeenCalledWith('No stack trace available');
        });

        it('should handle errors during socket cleanup with non-Error object', async () => {
            // Mock socket cleanup with non-Error
            const mockRoom = { fetchSockets: jest.fn().mockRejectedValue('string error') } as MockRoom;
            server.in.mockReturnValue(mockRoom as any);

            // Call the private method
            const result = await (gateway as any).cleanupRoomSockets('test-channel');

            // Verify error result contains a proper Error object
            expect(result).toEqual({
                success: false,
                error: expect.objectContaining({
                    message: 'Unknown error',
                }),
            });
        });
    });

    describe('setupEventListeners', () => {
        it('should set up all event listeners', () => {
            // Clear previous call counts
            jest.clearAllMocks();
            eventBus.on.mockClear();

            // Call the private method
            (gateway as any).setupEventListeners();

            // Verify both event listeners are set up
            expect(eventBus.on).toHaveBeenCalledTimes(2);
            expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), 'game-end-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.any(Function), 'game-end-gateway');
            expect((gateway as any).logger.debug).toHaveBeenCalledWith('All event listeners set up for game end gateway');
        });
    });

    describe('event handlers error handling', () => {
        it('should handle errors in handlePlayerAbandonedEvent', () => {
            // Arrange - setup to cause error
            const event = {
                channelId: 'test-channel',
                playerId: 'player-1',
                isCurrentTurnPlayer: true,
            };

            // Mock method to throw error
            jest.spyOn(gateway as any, 'checkLastPlayerRemaining').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act - call the handler directly
            (gateway as any).handlePlayerAbandonedEvent(event);

            // Assert - verify error is handled
            expect((gateway as any).logger.error).toHaveBeenCalledWith('Error handling player abandoned event for channel test-channel: Test error');
        });

        it('should handle errors in handleGameEndedEvent', () => {
            // Arrange - setup to cause error
            const event = {
                channelId: 'test-channel',
            };

            // Mock method to throw error
            jest.spyOn(gateway as any, 'performGameEndCleanup').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act - call the handler directly
            (gateway as any).handleGameEndedEvent(event);

            // Assert - verify error is handled
            expect((gateway as any).logger.error).toHaveBeenCalledWith('Error handling game ended event for channel test-channel: Test error');
        });
    });
});
