// import { GameStateEventType, PlayerAbandonmentType, TimerEventType } from '@app/modules/live-session/events/event-types';
// import { LiveSession } from '@app/modules/live-session/models/session.model';
// import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
// import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
// import { SessionTransitionService } from '@app/modules/live-session/services/session-transition.service';
// import { GameEndReason, GameSocketEvent } from '@common/dtos/game-event.dto';
// import { Test, TestingModule } from '@nestjs/testing';
// import { Server } from 'socket.io';
// import { GameEndGateway } from './game-end.gateway';

// // Mock interfaces for testing
// interface MockSocket {
//     id: string;
//     leave: jest.Mock;
// }

// interface MockRoom {
//     fetchSockets: jest.Mock<Promise<MockSocket[]>>;
// }

// // Mock event types to match required interface shapes
// interface MockGameEndedEvent {
//     type: GameStateEventType.GameEnded;
//     channelId: string;
// }

// interface MockPlayerAbandonedEvent {
//     channelId: string;
//     playerId: string;
//     isCurrentTurnPlayer: boolean;
//     type: PlayerAbandonmentType.PlayerAbandoned;
// }

// // Event handler type definitions
// type PlayerAbandonedHandlerType = (event: MockPlayerAbandonedEvent) => void;
// type GameEndedHandlerType = (event: MockGameEndedEvent) => void;

// describe('GameEndGateway', () => {
//     let gateway: GameEndGateway;
//     let eventBus: jest.Mocked<EventBusService>;
//     let sessionOrchestrator: jest.Mocked<LiveSessionOrchestrator>;
//     let sessionTransitionService: jest.Mocked<SessionTransitionService>;
//     let server: jest.Mocked<Server>;

//     // Mock event subscription
//     const mockSubscription = { unsubscribe: jest.fn() };

//     // Store event handlers for testing
//     let playerAbandonedHandler: PlayerAbandonedHandlerType;
//     let gameEndedHandler: GameEndedHandlerType;

//     beforeEach(async () => {
//         jest.clearAllMocks();

//         // Create mocks for dependencies
//         eventBus = {
//             on: jest.fn().mockReturnValue(mockSubscription),
//             emit: jest.fn(),
//             unsubscribeAll: jest.fn(),
//         } as unknown as jest.Mocked<EventBusService>;

//         // Setup mock event handlers
//         eventBus.on.mockImplementation((eventType, handler) => {
//             if (eventType === PlayerAbandonmentType.PlayerAbandoned) {
//                 playerAbandonedHandler = handler as PlayerAbandonedHandlerType;
//             } else if (eventType === GameStateEventType.GameEnded) {
//                 gameEndedHandler = handler as GameEndedHandlerType;
//             }
//             return mockSubscription;
//         });

//         sessionOrchestrator = {
//             getSession: jest.fn(),
//         } as unknown as jest.Mocked<LiveSessionOrchestrator>;

//         sessionTransitionService = {
//             cleanupAfterGameEnd: jest.fn(),
//         } as unknown as jest.Mocked<SessionTransitionService>;

//         server = {
//             to: jest.fn().mockReturnThis(),
//             in: jest.fn().mockReturnThis(),
//             emit: jest.fn(),
//         } as unknown as jest.Mocked<Server>;

//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 GameEndGateway,
//                 { provide: EventBusService, useValue: eventBus },
//                 { provide: LiveSessionOrchestrator, useValue: sessionOrchestrator },
//                 { provide: SessionTransitionService, useValue: sessionTransitionService },
//             ],
//         }).compile();

//         gateway = module.get<GameEndGateway>(GameEndGateway);
//         // Set server property manually as it's usually set by WebSocketGateway decorator
//         (gateway as any).server = server;
//         // Replace logger with a mock to avoid console output during tests
//         (gateway as any).logger = { log: jest.fn(), error: jest.fn(), debug: jest.fn(), warn: jest.fn() };

//         // Initialize the gateway to set up event handlers
//         gateway.onModuleInit();
//     });

//     it('should be defined', () => {
//         expect(gateway).toBeDefined();
//     });

//     describe('onModuleInit', () => {
//         it('should set up event listeners successfully', () => {
//             // Verify event subscriptions are set up
//             expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), 'game-end-gateway');
//             expect(eventBus.on).toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.any(Function), 'game-end-gateway');
//             expect((gateway as any).logger.log).toHaveBeenCalledWith('Game end event listeners set up successfully');
//         });

//         it('should handle errors during initialization', () => {
//             // Clear previous calls
//             jest.clearAllMocks();

//             // Force an error during initialization
//             eventBus.on.mockImplementationOnce(() => {
//                 throw new Error('Test error');
//             });

//             gateway.onModuleInit();

//             // Verify error handling
//             expect((gateway as any).logger.error).toHaveBeenCalledWith('Failed to initialize game end event listeners: Test error');
//         });
//     });

//     describe('onModuleDestroy', () => {
//         it('should clean up event listeners and active rooms', () => {
//             // Add a mock room to active rooms
//             (gateway as any).activeRooms.add('test-room');

//             // Setup spy on private method
//             jest.spyOn(gateway as any, 'performGameEndCleanup');

//             gateway.onModuleDestroy();

//             // Verify cleanup
//             expect(mockSubscription.unsubscribe).toHaveBeenCalled();
//             expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('game-end-gateway');
//             expect((gateway as any).logger.log).toHaveBeenCalledWith('Game end gateway cleaned up successfully');
//         });

//         it('should handle errors during cleanup', () => {
//             // Force an error during cleanup
//             eventBus.unsubscribeAll.mockImplementationOnce(() => {
//                 throw new Error('Test error');
//             });

//             gateway.onModuleDestroy();

//             // Verify error handling
//             expect((gateway as any).logger.error).toHaveBeenCalledWith('Error during game end gateway cleanup: Test error');
//         });
//     });

//     describe('afterInit', () => {
//         it('should log initialization', () => {
//             gateway.afterInit();
//             expect((gateway as any).logger.log).toHaveBeenCalledWith('Game End Gateway initialized');
//         });
//     });

//     describe('handleGameEndByCombat', () => {
//         it('should emit game ended event with combat domination reason', () => {
//             const context = {
//                 channelId: 'test-channel',
//                 winnerId: 'player-1',
//                 reason: GameEndReason.CombatDomination,
//             };

//             gateway.handleGameEndByCombat(context);

//             // Verify game ended event emission
//             expect(server.to).toHaveBeenCalledWith('test-channel');
//             expect(server.emit).toHaveBeenCalledWith(
//                 GameSocketEvent.GameEnded,
//                 expect.objectContaining({
//                     channelId: 'test-channel',
//                     winnerId: 'player-1',
//                     reason: GameEndReason.CombatDomination,
//                 }),
//             );

//             // Verify notification of game ended
//             expect(eventBus.emit).toHaveBeenCalledWith(
//                 GameStateEventType.GameEnded,
//                 expect.objectContaining({
//                     channelId: 'test-channel',
//                 }),
//             );

//             // Verify room is added to active rooms
//             expect((gateway as any).activeRooms.has('test-channel')).toBeTruthy();
//         });

//         it('should handle errors during game end by combat', () => {
//             const context = {
//                 channelId: 'test-channel',
//                 winnerId: 'player-1',
//                 reason: GameEndReason.CombatDomination,
//             };

//             // Force an error during server.to
//             server.to.mockImplementationOnce(() => {
//                 throw new Error('Test error');
//             });

//             gateway.handleGameEndByCombat(context);

//             // Verify error handling
//             expect((gateway as any).logger.error).toHaveBeenCalledWith('Error emitting game ended event for channel test-channel: Test error');
//         });
//     });

//     describe('handlePlayerAbandonedEvent', () => {
//         const playerAbandonedEvent: MockPlayerAbandonedEvent = {
//             channelId: 'test-channel',
//             playerId: 'player-1',
//             isCurrentTurnPlayer: true,
//             type: PlayerAbandonmentType.PlayerAbandoned,
//         };

//         it('should handle last player remaining and declare winner', () => {
//             // Set up session with one active player and one abandoned player
//             const mockSession = {
//                 channelId: 'test-channel',
//                 roomId: 'test-channel',
//                 hostId: 'host-1',
//                 config: { size: 'small', numberOfPlayers: 2 },
//                 state: {
//                     currentTurnPlayerId: 'player-1',
//                     nextPlayerId: null,
//                     turnTimeRemaining: 30,
//                     activeParticipantCount: 1,
//                     debugModeEnabled: false,
//                 },
//                 participants: [
//                     { id: 'player-1', hasAbandoned: false },
//                     { id: 'player-2', hasAbandoned: true },
//                 ],
//                 worldMap: { size: 'small', terrain: [], objects: [] },
//             } as unknown as LiveSession;

//             sessionOrchestrator.getSession.mockReturnValue(mockSession);

//             // Call the handler directly
//             playerAbandonedHandler(playerAbandonedEvent);

//             // Verify game ended event emission for last player
//             expect(server.to).toHaveBeenCalledWith('test-channel');
//             expect(server.emit).toHaveBeenCalledWith(
//                 GameSocketEvent.GameEnded,
//                 expect.objectContaining({
//                     channelId: 'test-channel',
//                     winnerId: 'player-1',
//                     reason: GameEndReason.DefaultWin,
//                 }),
//             );

//             // Verify notification of game ended
//             expect(eventBus.emit).toHaveBeenCalledWith(
//                 GameStateEventType.GameEnded,
//                 expect.objectContaining({
//                     channelId: 'test-channel',
//                 }),
//             );
//         });

//         it('should do nothing if session is not found', () => {
//             sessionOrchestrator.getSession.mockReturnValue(null);

//             // Call the handler directly
//             playerAbandonedHandler(playerAbandonedEvent);

//             // Verify no game ended events were emitted
//             expect(server.emit).not.toHaveBeenCalled();
//             expect(eventBus.emit).not.toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.anything());
//         });

//         it('should do nothing if multiple active players remain', () => {
//             // Set up session with multiple active players
//             const mockSession = {
//                 channelId: 'test-channel',
//                 roomId: 'test-channel',
//                 hostId: 'host-1',
//                 config: { size: 'small', numberOfPlayers: 3 },
//                 state: {
//                     currentTurnPlayerId: 'player-1',
//                     nextPlayerId: 'player-2',
//                     turnTimeRemaining: 30,
//                     activeParticipantCount: 2,
//                     debugModeEnabled: false,
//                 },
//                 participants: [
//                     { id: 'player-1', hasAbandoned: false },
//                     { id: 'player-2', hasAbandoned: false },
//                     { id: 'player-3', hasAbandoned: true },
//                 ],
//                 worldMap: { size: 'small', terrain: [], objects: [] },
//             } as unknown as LiveSession;

//             sessionOrchestrator.getSession.mockReturnValue(mockSession);

//             // Call the handler directly
//             playerAbandonedHandler(playerAbandonedEvent);

//             // Verify no game ended events were emitted
//             expect(server.emit).not.toHaveBeenCalledWith(GameSocketEvent.GameEnded, expect.anything());
//             expect(eventBus.emit).not.toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.anything());
//         });

//         it('should handle errors during player abandoned event processing', () => {
//             // Force an error during session retrieval
//             sessionOrchestrator.getSession.mockImplementationOnce(() => {
//                 throw new Error('Test error');
//             });

//             // Call the handler directly
//             playerAbandonedHandler(playerAbandonedEvent);

//             // Verify error handling
//             expect((gateway as any).logger.error).toHaveBeenCalledWith('Error checking last player remaining for channel test-channel: Test error');
//         });
//     });

//     describe('handleGameEndedEvent', () => {
//         const gameEndedEvent: MockGameEndedEvent = {
//             channelId: 'test-channel',
//             type: GameStateEventType.GameEnded,
//         };

//         it('should perform comprehensive cleanup when game ends', async () => {
//             // Mock socket cleanup
//             const mockSocket1 = { id: 'socket-1', leave: jest.fn() };
//             const mockSocket2 = { id: 'socket-2', leave: jest.fn() };
//             const mockRoom = {
//                 fetchSockets: jest.fn().mockResolvedValue([mockSocket1, mockSocket2]),
//             } as MockRoom;

//             server.in.mockReturnValue(mockRoom as any);

//             // Call the handler directly
//             gameEndedHandler(gameEndedEvent);

//             // Verify timer stop event
//             expect(eventBus.emit).toHaveBeenCalledWith(
//                 TimerEventType.TimerStop,
//                 expect.objectContaining({
//                     channelId: 'test-channel',
//                 }),
//             );

//             // Wait for async operations to complete
//             await new Promise((resolve) => setTimeout(resolve, 0));

//             // Verify session cleanup
//             expect(sessionTransitionService.cleanupAfterGameEnd).toHaveBeenCalledWith('test-channel');
//         });

//         it('should handle errors during game ended event processing', () => {
//             // Force an error during timer stop
//             eventBus.emit.mockImplementationOnce(() => {
//                 throw new Error('Test error');
//             });

//             // Call the handler directly
//             gameEndedHandler(gameEndedEvent);

//             // Verify error handling
//             expect((gateway as any).logger.error).toHaveBeenCalledWith('Error during game end cleanup for channel test-channel: Test error');
//         });

//         it('should handle errors during socket cleanup', async () => {
//             // Set up spy to capture error logging
//             const errorLogSpy = jest.spyOn((gateway as any).logger, 'error');

//             // Mock socket cleanup error
//             const mockRoom = {
//                 fetchSockets: jest.fn().mockRejectedValue(new Error('Socket cleanup error')),
//             } as MockRoom;

//             server.in.mockReturnValue(mockRoom as any);

//             // Call the handler directly
//             gameEndedHandler(gameEndedEvent);

//             // Wait for async operations to complete
//             await new Promise((resolve) => setTimeout(resolve, 100));

//             // Verify error handling
//             expect(errorLogSpy).toHaveBeenCalledWith(expect.stringContaining('Error cleaning up sockets for channel test-channel'));
//         });
//     });

//     describe('internal methods', () => {
//         it('should cleanup all sockets in a room', async () => {
//             // Setup mock sockets
//             const mockSocket1 = { id: 'socket-1', leave: jest.fn() };
//             const mockSocket2 = { id: 'socket-2', leave: jest.fn() };
//             const mockRoom = { fetchSockets: jest.fn().mockResolvedValue([mockSocket1, mockSocket2]) } as MockRoom;
//             server.in.mockReturnValue(mockRoom as any);

//             // Call the private method using type casting
//             const result = await (gateway as any).cleanupRoomSockets('test-channel');

//             // Verify socket cleanup
//             expect(mockSocket1.leave).toHaveBeenCalledWith('test-channel');
//             expect(mockSocket2.leave).toHaveBeenCalledWith('test-channel');
//             expect(result).toEqual({ success: true });
//         });

//         it('should handle errors during socket cleanup', async () => {
//             // Mock socket cleanup error
//             const mockRoom = { fetchSockets: jest.fn().mockRejectedValue(new Error('Socket cleanup error')) } as MockRoom;
//             server.in.mockReturnValue(mockRoom as any);

//             // Call the private method
//             const result = await (gateway as any).cleanupRoomSockets('test-channel');

//             // Verify error result
//             expect(result).toEqual({ success: false, error: expect.any(Error) });
//         });

//         it('should cleanup all active rooms', () => {
//             // Add mock rooms to active rooms
//             (gateway as any).activeRooms.add('room-1');
//             (gateway as any).activeRooms.add('room-2');

//             // Setup spies on private methods
//             const performGameEndCleanupSpy = jest.spyOn(gateway as any, 'performGameEndCleanup');

//             // Call the private method
//             (gateway as any).cleanupAllRooms();

//             // Verify cleanup for each room
//             expect(performGameEndCleanupSpy).toHaveBeenCalledWith('room-1');
//             expect(performGameEndCleanupSpy).toHaveBeenCalledWith('room-2');
//             expect((gateway as any).activeRooms.size).toBe(0);
//         });

//         it('should handle errors during room cleanup', () => {
//             // Add mock room to active rooms
//             (gateway as any).activeRooms.add('room-1');

//             // Setup spy to throw error
//             jest.spyOn(gateway as any, 'performGameEndCleanup').mockImplementation(() => {
//                 throw new Error('Cleanup error');
//             });

//             // Call the private method
//             (gateway as any).cleanupAllRooms();

//             // Verify error handling
//             expect((gateway as any).logger.error).toHaveBeenCalledWith('Error cleaning up all rooms: Cleanup error');
//         });
//     });
// });
