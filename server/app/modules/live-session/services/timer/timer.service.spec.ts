import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { GameStateManager } from '@app/modules/live-session/services/game-state-manager/game-state-manager.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Test, TestingModule } from '@nestjs/testing';
import { TimerService } from './timer.service';

describe('TimerService', () => {
    let service: TimerService;
    let gameStateManager: GameStateManager;
    let sessionOrchestrator: LiveSessionOrchestrator;
    let eventBus: EventBusService;
    let clearIntervalSpy: jest.SpyInstance;
    let setIntervalSpy: jest.SpyInstance;
    
    // Mock data
    const mockChannelId = 'test-channel-id';
    const mockSession: Partial<LiveSession> = {
        channelId: mockChannelId,
        state: {
            currentTurnPlayerId: 'player1',
            nextPlayerId: 'player2',
            turnTimeRemaining: 30,
            activeParticipantCount: 2,
            debugModeEnabled: false
        }
    };

    // Function to mock setInterval and clearInterval
    const mockMockTimeout = {} as NodeJS.Timeout;
    
    beforeEach(async () => {
        // Mock timers
        jest.useFakeTimers();
        
        // Mock the global functions instead of replacing them
        setIntervalSpy = jest.spyOn(global, 'setInterval').mockReturnValue(mockMockTimeout);
        clearIntervalSpy = jest.spyOn(global, 'clearInterval').mockImplementation(() => {});

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                TimerService,
                {
                    provide: GameStateManager,
                    useValue: {
                        updateTurnTimeRemaining: jest.fn(),
                    },
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn().mockImplementation((channelId: string) => {
                            return channelId === mockChannelId ? mockSession : undefined;
                        }),
                    },
                },
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn(),
                        emit: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = module.get<TimerService>(TimerService);
        gameStateManager = module.get<GameStateManager>(GameStateManager);
        sessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
        eventBus = module.get<EventBusService>(EventBusService);
    });

    afterEach(() => {
        jest.clearAllMocks();
        setIntervalSpy.mockRestore();
        clearIntervalSpy.mockRestore();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('onModuleInit', () => {
        it('should register a handler for timer reset events', () => {
            service.onModuleInit();
            expect(eventBus.on).toHaveBeenCalledWith(
                TimerEventType.InternalTimerReset,
                expect.any(Function)
            );
        });

        it('should reset the timer with default time when no new time is provided', () => {
            // Create a spy on setTimeAndRestartIfRunning
            const setTimeAndRestartSpy = jest.spyOn(service, 'setTimeAndRestartIfRunning');

            // Manually call onModuleInit
            service.onModuleInit();

            // Find the registered callback function
            const onCall = (eventBus.on as jest.Mock).mock.calls[0];
            const registeredCallback = onCall[1];

            // Call the callback function without a newTime value
            registeredCallback({ channelId: mockChannelId });

            // Verify setTimeAndRestartIfRunning was called with default time
            expect(setTimeAndRestartSpy).toHaveBeenCalledWith(
                mockChannelId,
                TIMER_CONSTANTS.cycleSeconds
            );
        });

        it('should reset the timer with provided time when available', () => {
            // Create a spy on setTimeAndRestartIfRunning
            const setTimeAndRestartSpy = jest.spyOn(service, 'setTimeAndRestartIfRunning');

            // Manually call onModuleInit
            service.onModuleInit();

            // Find the registered callback function
            const onCall = (eventBus.on as jest.Mock).mock.calls[0];
            const registeredCallback = onCall[1];

            // Call the callback function with a newTime value
            const customTime = 15;
            registeredCallback({ channelId: mockChannelId, newTime: customTime });

            // Verify setTimeAndRestartIfRunning was called with custom time
            expect(setTimeAndRestartSpy).toHaveBeenCalledWith(
                mockChannelId,
                customTime
            );
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up all timers', () => {
            const cleanupAllTimersSpy = jest.spyOn(service, 'cleanupAllTimers');
            
            service.onModuleDestroy();
            
            expect(cleanupAllTimersSpy).toHaveBeenCalled();
        });
    });

    describe('startTimer', () => {
        it('should start a timer for a valid session', () => {
            const result = service.startTimer(mockChannelId);
            
            expect(result).toBe(true);
            expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(
                mockChannelId,
                mockSession.state.turnTimeRemaining
            );
            expect(setIntervalSpy).toHaveBeenCalled();
        });

        it('should use the provided initial time if specified', () => {
            const initialTime = 45;
            const result = service.startTimer(mockChannelId, initialTime);
            
            expect(result).toBe(true);
            expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(
                mockChannelId,
                initialTime
            );
        });

        it('should return false if a timer already exists for the channel', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Try to start it again
            const result = service.startTimer(mockChannelId);
            
            expect(result).toBe(false);
        });

        it('should return false if the session does not exist', () => {
            const nonExistentChannelId = 'non-existent-channel';
            const result = service.startTimer(nonExistentChannelId);
            
            expect(result).toBe(false);
            expect(gameStateManager.updateTurnTimeRemaining).not.toHaveBeenCalled();
        });

        it('should use session.state.turnTimeRemaining when initialTime is undefined', () => {
            // Clear any previous calls
            gameStateManager.updateTurnTimeRemaining = jest.fn();
            
            // Set a specific value for turnTimeRemaining
            mockSession.state.turnTimeRemaining = 42;
            
            // Call startTimer without initialTime
            const result = service.startTimer(mockChannelId);
            
            expect(result).toBe(true);
            expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(
                mockChannelId,
                42 // Should use the value from session.state.turnTimeRemaining
            );
        });

        it('should set up an interval that calls tickTimer with the correct interval', () => {
            // Clear mocks
            setIntervalSpy.mockClear();
            
            // Start the timer
            service.startTimer(mockChannelId);
            
            // Verify setInterval was called with the correct interval
            expect(setIntervalSpy).toHaveBeenCalledWith(
                expect.any(Function), 
                TIMER_CONSTANTS.tickIntervalMs
            );
            
            // Get the callback function and verify it calls tickTimer
            const callback = setIntervalSpy.mock.calls[0][0];
            const tickTimerSpy = jest.spyOn(service as any, 'tickTimer');
            
            // Call the callback
            callback();
            
            // Verify tickTimer was called with the correct parameter
            expect(tickTimerSpy).toHaveBeenCalledWith(mockChannelId);
        });
    });

    describe('stopTimer', () => {
        it('should stop an existing timer', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Then stop it
            const result = service.stopTimer(mockChannelId);
            
            expect(result).toBe(true);
            expect(clearIntervalSpy).toHaveBeenCalled();
        });

        it('should return false if no timer exists for the channel', () => {
            const result = service.stopTimer(mockChannelId);
            
            expect(result).toBe(false);
            expect(clearIntervalSpy).not.toHaveBeenCalled();
        });

        it('should clean up paused timers if they exist', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Pause it
            service.pauseTimer(mockChannelId);
            
            // Then stop it
            const result = service.stopTimer(mockChannelId);
            
            expect(result).toBe(true);
            expect(clearIntervalSpy).toHaveBeenCalled();
        });

        it('should delete the paused timer if one exists', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Manually set a paused timer
            (service as any).pausedTimers[mockChannelId] = 30;
            
            // Verify the paused timer exists
            expect((service as any).pausedTimers[mockChannelId]).toBeDefined();
            
            // Stop the timer
            service.stopTimer(mockChannelId);
            
            // Verify the paused timer was deleted
            expect((service as any).pausedTimers[mockChannelId]).toBeUndefined();
        });

        it('should skip deleting paused timer if none exists', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Make sure no paused timer exists
            expect((service as any).pausedTimers[mockChannelId]).toBeUndefined();
            
            // Create a spy to monitor object deletions
            const deletePropertySpy = jest.spyOn(Object.prototype, 'hasOwnProperty');
            
            // Stop the timer
            service.stopTimer(mockChannelId);
            
            // Verify the timer was deleted
            expect((service as any).timers[mockChannelId]).toBeUndefined();
            
            // Restore the spy
            deletePropertySpy.mockRestore();
        });
    });

    describe('pauseTimer', () => {
        it('should pause an existing timer', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Then pause it
            const result = service.pauseTimer(mockChannelId);
            
            expect(result).toBe(true);
            expect(clearIntervalSpy).toHaveBeenCalled();
        });

        it('should return false if no timer exists for the channel', () => {
            const result = service.pauseTimer(mockChannelId);
            
            expect(result).toBe(false);
            expect(clearIntervalSpy).not.toHaveBeenCalled();
        });

        it('should return false if the session does not exist', () => {
            // Mock sessionOrchestrator.getSession to return undefined for this test
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);
            
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Then try to pause it
            const result = service.pauseTimer(mockChannelId);
            
            expect(result).toBe(false);
        });

        it('should correctly store the remaining time in pausedTimers', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Mock the getRemainingTime to return a specific value
            jest.spyOn(service, 'getRemainingTime').mockReturnValueOnce(25);
            
            // Then pause it
            const result = service.pauseTimer(mockChannelId);
            
            // Verify the result
            expect(result).toBe(true);
            
            // Verify the value was stored in pausedTimers
            expect((service as any).pausedTimers[mockChannelId]).toBe(25);
        });

        it('should clear the interval for the timer', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Reset the mocks
            clearIntervalSpy.mockClear();
            
            // Pause the timer
            service.pauseTimer(mockChannelId);
            
            // Verify clearInterval was called with the correct timer
            expect(clearIntervalSpy).toHaveBeenCalledWith(mockMockTimeout);
            
            // Verify the timer is still in the timers object
            // This ensures we're actually testing the line that clears the interval
            // without deleting the timer reference (compared to stopTimer which does both)
            expect((service as any).timers[mockChannelId]).toBeDefined();
        });

        it('should only clear the interval without deleting the timer reference', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Store a reference to the original timer object
            const originalTimer = { ...service['timers'] };
            
            // Pause the timer
            service.pauseTimer(mockChannelId);
            
            // Verify the timer reference still exists
            expect(service['timers'][mockChannelId]).toBe(originalTimer[mockChannelId]);
        });
    });

    describe('resumeTimer', () => {
        it('should resume a paused timer', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Pause it
            service.pauseTimer(mockChannelId);
            
            // Then resume it
            const result = service.resumeTimer(mockChannelId);
            
            expect(result).toBe(true);
            expect(setIntervalSpy).toHaveBeenCalledTimes(2); // Once for start, once for resume
        });

        it('should return false if no paused timer exists for the channel', () => {
            const result = service.resumeTimer(mockChannelId);
            
            expect(result).toBe(false);
            expect(setIntervalSpy).not.toHaveBeenCalled();
        });

        it('should clear an existing timer before resuming if it exists', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Pause it
            service.pauseTimer(mockChannelId);
            
            // Start another timer manually (this shouldn't happen normally)
            (service as any).timers[mockChannelId] = 1; // Set a dummy value
            
            // Then resume it
            const result = service.resumeTimer(mockChannelId);
            
            expect(result).toBe(true);
            expect(clearIntervalSpy).toHaveBeenCalledTimes(2); // Once for pause, once for removing the existing timer
        });

        it('should set up an interval that calls tickTimer', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Pause it
            service.pauseTimer(mockChannelId);
            
            // Reset the mocks
            setIntervalSpy.mockClear();
            
            // Then resume it
            const result = service.resumeTimer(mockChannelId);
            
            // Verify the result
            expect(result).toBe(true);
            
            // Verify setInterval was called with the correct parameters
            expect(setIntervalSpy).toHaveBeenCalledTimes(1);
            
            // Get the callback function passed to setInterval
            const intervalCallback = setIntervalSpy.mock.calls[0][0];
            
            // Create a spy on the tickTimer method
            const tickTimerSpy = jest.spyOn(service as any, 'tickTimer');
            
            // Call the callback function
            intervalCallback();
            
            // Verify tickTimer was called with the correct parameters
            expect(tickTimerSpy).toHaveBeenCalledWith(mockChannelId);
        });
    });

    describe('setTimeAndRestartIfRunning', () => {
        it('should set time and restart a running timer', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Reset mocks for clearer test assertions
            setIntervalSpy.mockClear();
            clearIntervalSpy.mockClear();
            
            // Then set time and restart
            const newTime = 20;
            const result = service.setTimeAndRestartIfRunning(mockChannelId, newTime);
            
            expect(result).toBe(true);
            expect(clearIntervalSpy).toHaveBeenCalledTimes(1); // Once for stopping the timer
            expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(mockChannelId, newTime);
            expect(setIntervalSpy).toHaveBeenCalled();
        });

        it('should use default time (cycleSeconds) if no newTime provided', () => {
            // Start a timer first
            service.startTimer(mockChannelId);
            
            // Reset mocks for clearer test assertions
            setIntervalSpy.mockClear();
            gameStateManager.updateTurnTimeRemaining = jest.fn();
            
            // Then set time and restart without specifying newTime
            const result = service.setTimeAndRestartIfRunning(mockChannelId);
            
            expect(result).toBe(true);
            expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(
                mockChannelId, 
                TIMER_CONSTANTS.cycleSeconds
            );
        });

        it('should return false if setting time fails', () => {
            // Mock sessionOrchestrator.getSession to return undefined for this test
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);
            
            const result = service.setTimeAndRestartIfRunning(mockChannelId);
            
            expect(result).toBe(false);
            expect(gameStateManager.updateTurnTimeRemaining).not.toHaveBeenCalled();
        });
    });

    describe('getRemainingTime', () => {
        it('should return the remaining time for a valid session', () => {
            const remainingTime = service.getRemainingTime(mockChannelId);
            
            expect(remainingTime).toBe(mockSession.state.turnTimeRemaining);
        });

        it('should return null if the session does not exist', () => {
            const nonExistentChannelId = 'non-existent-channel';
            const remainingTime = service.getRemainingTime(nonExistentChannelId);
            
            expect(remainingTime).toBeNull();
        });
    });

    describe('cleanupAllTimers', () => {
        it('should clean up all active timers', () => {
            // Start a couple of timers
            service.startTimer(mockChannelId);
            
            // Mock another session
            jest.spyOn(sessionOrchestrator, 'getSession').mockImplementation((channelId: string) => {
                if (channelId === mockChannelId || channelId === 'channel2') {
                    return { ...mockSession, channelId } as unknown as LiveSession;
                }
                return undefined;
            });
            
            service.startTimer('channel2');
            
            // Clean up all timers
            service.cleanupAllTimers();
            
            expect(clearIntervalSpy).toHaveBeenCalledTimes(2);
        });

        it('should clean up all paused timers', () => {
            // Start and pause a timer
            service.startTimer(mockChannelId);
            service.pauseTimer(mockChannelId);
            
            // Clean up all timers
            service.cleanupAllTimers();
            
            expect(clearIntervalSpy).toHaveBeenCalled();
        });

        it('should do nothing if no timers exist', () => {
            service.cleanupAllTimers();
            expect(clearIntervalSpy).not.toHaveBeenCalled();
        });
    });

    describe('tickTimer', () => {
        it('should decrement the timer and emit a timer updated event', () => {
            // Start a timer to initialize everything
            service.startTimer(mockChannelId);
            
            // Mock current time
            const currentTime = 30;
            const updatedTime = 29;
            mockSession.state.turnTimeRemaining = currentTime;
            
            // Manually call the tick function
            (service as any).tickTimer(mockChannelId);
            
            // Verify the time was updated
            expect(gameStateManager.updateTurnTimeRemaining).toHaveBeenCalledWith(
                mockChannelId,
                updatedTime
            );
            
            // Verify an event was emitted
            expect(eventBus.emit).toHaveBeenCalledWith(
                TimerEventType.TimerUpdated,
                expect.objectContaining({
                    channelId: mockChannelId,
                    timeRemaining: updatedTime
                })
            );
        });

        it('should emit timer expired event and reset timer when time reaches zero', () => {
            // Start a timer to initialize everything
            service.startTimer(mockChannelId);
            
            // Mock current time as 1 so it will expire on this tick
            mockSession.state.turnTimeRemaining = 1;
            
            // Create a spy on setTimeAndRestartIfRunning
            const setTimeAndRestartSpy = jest.spyOn(service, 'setTimeAndRestartIfRunning');
            
            // Manually call the tick function
            (service as any).tickTimer(mockChannelId);
            
            // Verify timer expired event was emitted
            expect(eventBus.emit).toHaveBeenCalledWith(
                TimerEventType.TimerExpired,
                expect.objectContaining({
                    channelId: mockChannelId
                })
            );
            
            // Verify timer was reset
            expect(setTimeAndRestartSpy).toHaveBeenCalledWith(
                mockChannelId,
                TIMER_CONSTANTS.cycleSeconds
            );
        });

        it('should stop the timer if the session does not exist', () => {
            // Start a timer to initialize everything
            service.startTimer(mockChannelId);
            
            // Mock sessionOrchestrator.getSession to return undefined for this test
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);
            
            // Create a spy on stopTimer
            const stopTimerSpy = jest.spyOn(service, 'stopTimer');
            
            // Manually call the tick function
            (service as any).tickTimer(mockChannelId);
            
            // Verify timer was stopped
            expect(stopTimerSpy).toHaveBeenCalledWith(mockChannelId);
        });
    });

    describe('comprehensive coverage test', () => {
        it('should ensure all code paths in stopTimer are covered', () => {
            // Create a new service for this isolated test
            const newService = new TimerService(
                gameStateManager as any,
                sessionOrchestrator as any,
                eventBus as any
            );
            
            // Create a spy on clearInterval to avoid actually calling it
            const clearSpy = jest.spyOn(global, 'clearInterval').mockImplementation(() => {});
            
            // 1. Test with a timer but no paused timer
            newService['timers']['channel1'] = {} as any;
            expect(newService.stopTimer('channel1')).toBe(true);
            expect(newService['timers']['channel1']).toBeUndefined();
            
            // 2. Test with both a timer and a paused timer
            newService['timers']['channel2'] = {} as any;
            newService['pausedTimers']['channel2'] = 30;
            expect(newService.stopTimer('channel2')).toBe(true);
            expect(newService['timers']['channel2']).toBeUndefined();
            expect(newService['pausedTimers']['channel2']).toBeUndefined();
            
            // Clean up
            clearSpy.mockRestore();
        });
    });
    
    describe('direct branch coverage', () => {
        it('should cover all branches in stopTimer', () => {
            // 1. Test the case where there's no timer
            const result1 = service.stopTimer('non-existent-channel');
            expect(result1).toBe(false);
            
            // 2. Test the case where there's a timer but no paused timer
            service['timers']['test-channel-1'] = {} as any;
            const result2 = service.stopTimer('test-channel-1');
            expect(result2).toBe(true);
            expect(service['timers']['test-channel-1']).toBeUndefined();
            
            // 3. Test the case where there's both a timer and a paused timer
            service['timers']['test-channel-2'] = {} as any;
            service['pausedTimers']['test-channel-2'] = 50;
            const result3 = service.stopTimer('test-channel-2');
            expect(result3).toBe(true);
            expect(service['timers']['test-channel-2']).toBeUndefined();
            expect(service['pausedTimers']['test-channel-2']).toBeUndefined();
        });
        
        it('should cover obscure branch in pauseTimer', () => {
            // Mock getRemainingTime to return null
            jest.spyOn(service, 'getRemainingTime').mockReturnValueOnce(null);
            
            // Setup timer
            service['timers']['obscure-channel'] = {} as any;
            
            // Call pauseTimer
            const result = service.pauseTimer('obscure-channel');
            
            // Should return false due to null remaining time
            expect(result).toBe(false);
        });
    });
});
