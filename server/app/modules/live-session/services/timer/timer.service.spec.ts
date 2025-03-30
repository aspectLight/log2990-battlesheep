// import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';
// import { InternalTimerResetEvent } from '@app/modules/live-session/events/payloads/timer.event-payload';
// import { TimerEventType } from '@app/modules/live-session/events/types/timer.event-type';
// import { LiveSession } from '@app/modules/live-session/models/session.model';
// import { GameSize } from '@common/enums/game-size.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { Subject, Subscription } from 'rxjs';
// import { EventBusService } from './event-bus.service';
// import { GameStateManager } from './game-state-manager.service';
// import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
// import { TimerService } from './timer.service';

// describe('TimerService', () => {
//     let service: TimerService;
//     let gameStateManager: GameStateManager;
//     let sessionOrchestrator: LiveSessionOrchestrator;
//     let eventBus: EventBusService;

//     // We need to spy on the prototype methods of Logger
//     let logSpy: jest.SpyInstance;
//     let warnSpy: jest.SpyInstance;
//     let debugSpy: jest.SpyInstance;
//     let errorSpy: jest.SpyInstance;
//     let verboseSpy: jest.SpyInstance;

//     // Constants for testing
//     const channelId = 'test-channel';
//     const nonExistentChannelId = 'nonexistent-channel';
//     const initialTime = 30;
//     const updatedTime = 15;

//     // Create a helper to access private tickTimer method
//     const invokeTickTimer = (timerService: TimerService, id: string): void => {
//         // Use Reflect to access the private method
//         return Reflect.apply(Reflect.get(Object.getPrototypeOf(timerService), 'tickTimer'), timerService, [id]);
//     };

//     // Mock session for testing
//     const createMockSession = (): LiveSession => ({
//         roomId: 'test-room',
//         channelId,
//         hostId: 'host-id',
//         state: {
//             currentTurnPlayerId: 'player1',
//             nextPlayerId: 'player2',
//             turnTimeRemaining: initialTime,
//             activeParticipantCount: 2,
//         },
//         config: {
//             numberOfPlayers: 2,
//             size: GameSize.Medium,
//         },
//         participants: [],
//         worldMap: {
//             size: GameSize.Medium,
//             terrain: [],
//             objects: [],
//         },
//         onGameEnd: new Subject<void>(),
//         endGame: jest.fn(),
//     });

//     beforeEach(async () => {
//         // Mock Logger prototype methods
//         logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
//         warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
//         debugSpy = jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
//         errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
//         verboseSpy = jest.spyOn(Logger.prototype, 'verbose').mockImplementation(() => undefined);

//         // Set up the testing module
//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 TimerService,
//                 {
//                     provide: GameStateManager,
//                     useValue: {
//                         updateTurnTimeRemaining: jest.fn().mockReturnValue(true),
//                     },
//                 },
//                 {
//                     provide: LiveSessionOrchestrator,
//                     useValue: {
//                         getSession: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: EventBusService,
//                     useValue: {
//                         emit: jest.fn(),
//                         on: jest.fn().mockReturnValue(new Subscription()),
//                     },
//                 },
//             ],
//         }).compile();

//         service = module.get<TimerService>(TimerService);
//         gameStateManager = module.get<GameStateManager>(GameStateManager);
//         sessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
//         eventBus = module.get<EventBusService>(EventBusService);

//         // Mock default getSession behavior
//         jest.spyOn(sessionOrchestrator, 'getSession').mockImplementation((id) => {
//             if (id === channelId) {
//                 return createMockSession();
//             }
//             return null;
//         });

//         // Clear interval to avoid actual timer execution in tests
//         jest.spyOn(global, 'setInterval').mockImplementation(() => {
//             return { ref: jest.fn() } as unknown as NodeJS.Timeout;
//         });
//         jest.spyOn(global, 'clearInterval').mockImplementation(jest.fn());
//     });

//     afterEach(() => {
//         jest.clearAllMocks();
//     });

//     describe('onModuleInit', () => {
//         it('should subscribe to internal timer reset events', () => {
//             service.onModuleInit();
//             expect(eventBus.on).toHaveBeenCalledWith(TimerEventType.InternalTimerReset, expect.any(Function));
//         });

//         it('should handle internal timer reset events with specified time', () => {
//             // First set up the spy to capture the callback
//             const onSpy = jest.spyOn(eventBus, 'on');
//             service.onModuleInit();

//             // Get the callback that was passed to eventBus.on
//             const callback = onSpy.mock.calls[0][1];

//             // Create a mock implementation for setTimeAndRestartIfRunning
//             const setTimeSpy = jest.spyOn(service, 'setTimeAndRestartIfRunning').mockReturnValue(true);

//             // Call the callback with a test event
//             const timerResetEvent: InternalTimerResetEvent = {
//                 type: TimerEventType.InternalTimerReset,
//                 channelId,
//                 newTime: updatedTime,
//             };
//             callback(timerResetEvent);

//             expect(setTimeSpy).toHaveBeenCalledWith(channelId, updatedTime);
//             expect(logSpy).toHaveBeenCalledWith(expect.stringContaining(channelId));
//         });

//         it('should handle internal timer reset events with default time', () => {
//             // First set up the spy to capture the callback
//             const onSpy = jest.spyOn(eventBus, 'on');
//             service.onModuleInit();

//             // Get the callback that was passed to eventBus.on
//             const callback = onSpy.mock.calls[0][1];

//             // Create a mock implementation for setTimeAndRestartIfRunning
//             const setTimeSpy = jest.spyOn(service, 'setTimeAndRestartIfRunning').mockReturnValue(true);

//             // Call the callback with a test event without newTime
//             const timerResetEvent: InternalTimerResetEvent = {
//                 type: TimerEventType.InternalTimerReset,
//                 channelId,
//             };
//             callback(timerResetEvent);

//             expect(setTimeSpy).toHaveBeenCalledWith(channelId, TIMER_CONSTANTS.cycleSeconds);
//         });
//     });

//     describe('onModuleDestroy', () => {
//         it('should clean up all timers', () => {
//             const cleanupSpy = jest.spyOn(service, 'cleanupAllTimers');
//             service.onModuleDestroy();
//             expect(cleanupSpy).toHaveBeenCalled();
//         });
//     });

//     describe('startTimer', () => {
//         it('should start a timer successfully with session time', () => {
//             const result = service.startTimer(channelId);

//             expect(result).toBe(true);
//             expect(setInterval).toHaveBeenCalled();
//             expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(channelId, initialTime);
//             expect(logSpy).toHaveBeenCalledWith(expect.stringContaining(`Started timer for session ${channelId}`));
//         });

//         it('should start a timer successfully with provided initial time', () => {
//             const customTime = 45;
//             const result = service.startTimer(channelId, customTime);

//             expect(result).toBe(true);
//             expect(setInterval).toHaveBeenCalled();
//             expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(channelId, customTime);
//         });

//         it('should fail to start a timer for a non-existent session', () => {
//             const result = service.startTimer(nonExistentChannelId);

//             expect(result).toBe(false);
//             expect(setInterval).not.toHaveBeenCalled();
//             expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining(`session ${nonExistentChannelId} not found`));
//         });

//         it('should fail to start a timer when one is already running', () => {
//             // Start a timer first
//             service.startTimer(channelId);

//             // Clear mocks to check the next call
//             jest.clearAllMocks();

//             // Try to start again
//             const result = service.startTimer(channelId);

//             expect(result).toBe(false);
//             expect(setInterval).not.toHaveBeenCalled();
//             expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining(`timer already running for session ${channelId}`));
//         });
//     });

//     describe('stopTimer', () => {
//         it('should stop a running timer successfully', () => {
//             // Start a timer first
//             service.startTimer(channelId);

//             // Clear mocks to check the next call
//             jest.clearAllMocks();

//             // Stop the timer
//             const result = service.stopTimer(channelId);

//             expect(result).toBe(true);
//             expect(clearInterval).toHaveBeenCalled();
//             expect(logSpy).toHaveBeenCalledWith(expect.stringContaining(`Stopped timer for session ${channelId}`));
//         });

//         it('should fail to stop a timer that is not running', () => {
//             const result = service.stopTimer(channelId);

//             expect(result).toBe(false);
//             expect(clearInterval).not.toHaveBeenCalled();
//             expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining(`no active timer for session ${channelId}`));
//         });
//     });

//     describe('setTimeAndRestartIfRunning', () => {
//         it('should set time for a session without restarting when not running', () => {
//             const result = service.setTimeAndRestartIfRunning(channelId, updatedTime);

//             expect(result).toBe(true);
//             expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(channelId, updatedTime);
//             expect(setInterval).not.toHaveBeenCalled(); // Timer is not restarted
//         });

//         it('should set time and restart a running timer', () => {
//             // Start a timer first
//             service.startTimer(channelId);

//             // Clear mocks to check the next call
//             jest.clearAllMocks();

//             // Set time and restart
//             const result = service.setTimeAndRestartIfRunning(channelId, updatedTime);

//             expect(result).toBe(true);
//             expect(clearInterval).toHaveBeenCalled(); // Stop the timer
//             expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(channelId, updatedTime);
//             expect(setInterval).toHaveBeenCalled(); // Restart the timer
//         });

//         it('should set default time when no time is provided', () => {
//             const result = service.setTimeAndRestartIfRunning(channelId);

//             expect(result).toBe(true);
//             expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(channelId, TIMER_CONSTANTS.cycleSeconds);
//         });

//         it('should fail to set time for a non-existent session', () => {
//             const result = service.setTimeAndRestartIfRunning(nonExistentChannelId, updatedTime);

//             expect(result).toBe(false);
//             expect(gameStateManager.updateTurnTimeRemaining).not.toHaveBeenCalled();
//             expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining(`session ${nonExistentChannelId} not found`));
//         });
//     });

//     describe('getRemainingTime', () => {
//         it('should get the remaining time for a session', () => {
//             const result = service.getRemainingTime(channelId);

//             expect(result).toBe(initialTime);
//         });

//         it('should return null for a non-existent session', () => {
//             const result = service.getRemainingTime(nonExistentChannelId);

//             expect(result).toBeNull();
//             expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining(`session ${nonExistentChannelId} not found`));
//         });
//     });

//     describe('cleanupAllTimers', () => {
//         it('should clean up all active timers', () => {
//             // Start multiple timers
//             service.startTimer(channelId);

//             // Mock private timers object through a workaround
//             const mockTimers = { [channelId]: {} as NodeJS.Timeout };
//             Object.defineProperty(service, 'timers', {
//                 get: jest.fn(() => mockTimers),
//                 set: jest.fn(),
//                 configurable: true,
//             });

//             // Clear mocks to check new logs
//             jest.clearAllMocks();

//             // Call cleanup
//             service.cleanupAllTimers();

//             expect(clearInterval).toHaveBeenCalled();
//             expect(logSpy).toHaveBeenCalledWith(expect.stringContaining(`Cleaned up timer for channel ${channelId}`));
//             expect(logSpy).toHaveBeenCalledWith('All timers cleaned up');
//         });
//     });

//     describe('tickTimer (private method)', () => {
//         it('should update time and emit timer updated event', () => {
//             // Start a timer to set up the state
//             service.startTimer(channelId);

//             // Clear mocks
//             jest.clearAllMocks();

//             // Manually trigger a tick
//             invokeTickTimer(service, channelId);

//             // Verify the time was updated and event emitted
//             expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(channelId, initialTime - 1);
//             expect(eventBus.emit).toHaveBeenCalledWith(
//                 TimerEventType.TimerUpdated,
//                 expect.objectContaining({
//                     channelId,
//                     timeRemaining: initialTime - 1,
//                 }),
//             );
//         });

//         it('should emit timer expired event when time reaches zero', () => {
//             // Mock the session to return almost expired time
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue({
//                 ...createMockSession(),
//                 state: {
//                     ...createMockSession().state,
//                     turnTimeRemaining: 1, // This will become 0 after the tick
//                 },
//             });

//             // Start a timer
//             service.startTimer(channelId);

//             // Clear mocks
//             jest.clearAllMocks();

//             // Mock setTimeAndRestartIfRunning to avoid side effects
//             jest.spyOn(service, 'setTimeAndRestartIfRunning').mockReturnValue(true);

//             // Manually trigger a tick
//             invokeTickTimer(service, channelId);

//             // Verify timer expired event was emitted
//             expect(eventBus.emit).toHaveBeenCalledWith(TimerEventType.TimerExpired, expect.objectContaining({ channelId }));

//             // Verify the timer was reset
//             expect(service.setTimeAndRestartIfRunning).toHaveBeenCalledWith(channelId, TIMER_CONSTANTS.cycleSeconds);
//         });

//         it('should stop the timer if the session is not found', () => {
//             // Start a timer first
//             service.startTimer(channelId);

//             // Clear mocks
//             jest.clearAllMocks();

//             // Mock stopTimer to verify it's called
//             jest.spyOn(service, 'stopTimer').mockReturnValue(true);

//             // Make getSession return null to simulate missing session
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);

//             // Manually trigger a tick
//             invokeTickTimer(service, channelId);

//             // Verify the timer was stopped
//             expect(service.stopTimer).toHaveBeenCalledWith(channelId);
//             expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining(`session ${channelId} not found`));
//         });
//     });
// });
