import { CombatTimerExpiredEvent, CombatTimerUpdateEvent } from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { CombatManager } from '@app/modules/live-session/services/combat-manager/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { Test, TestingModule } from '@nestjs/testing';
import { CombatTimerService } from './combat-timer.service';

// Define the private interface for service for testing purposes
interface CombatTimerServicePrivate {
    timers: Record<string, NodeJS.Timeout>;
    tickTimer(channelId: string, attackerId: string, defenderId: string): void;
    determineTurnDuration(combat: CombatState): number;
    decrementTimeRemaining(channelId: string, attackerId: string, defenderId: string, combat: CombatState): number;
    emitTimerUpdateEvent(channelId: string, turnTimeRemaining: number): void;
    handleTimerExpiration(channelId: string, attackerId: string, defenderId: string): void;
    emitTimerExpiredEvent(channelId: string, attackerId: string, defenderId: string): void;
    setupNextTurn(channelId: string, attackerId: string, defenderId: string): void;
}

describe('CombatTimerService', () => {
    let service: CombatTimerService;
    let eventBusMock: jest.Mocked<EventBusService>;
    let combatOrchestratorMock: jest.Mocked<CombatOrchestratorService>;
    let combatManagerMock: jest.Mocked<CombatManager>;

    // Test constants
    const CHANNEL_ID = 'test-channel';
    const ATTACKER_ID = 'attacker-id';
    const DEFENDER_ID = 'defender-id';
    const COMBAT_KEY = 'test-channel:attacker-id:defender-id';
    const OTHER_COMBAT_KEY = 'test-channel:other-attacker:defender-id';

    const STANDARD_TURN_DURATION = 5;
    const NO_EVASION_TURN_DURATION = 3;

    const mockCombatState: CombatState = {
        attackerId: ATTACKER_ID,
        defenderId: DEFENDER_ID,
        channelId: CHANNEL_ID,
        combatTurn: {
            currentAttackerId: ATTACKER_ID,
            turnDuration: STANDARD_TURN_DURATION,
            turnTimeRemaining: STANDARD_TURN_DURATION,
        },
        evasionAttemptsLeft: {
            [ATTACKER_ID]: 2,
            [DEFENDER_ID]: 2,
        },
    };

    const mockCombatStateNoEvasion: CombatState = {
        ...mockCombatState,
        evasionAttemptsLeft: {
            [ATTACKER_ID]: 0,
            [DEFENDER_ID]: 2,
        },
    };

    beforeEach(async () => {
        // Create mocks for all dependencies
        eventBusMock = {
            emit: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        combatOrchestratorMock = {
            generateCombatKey: jest.fn().mockImplementation((channelId, attackerId) => {
                if (attackerId === 'other-attacker') {
                    return OTHER_COMBAT_KEY;
                }
                return COMBAT_KEY;
            }),
            getCombat: jest.fn().mockReturnValue(mockCombatState),
        } as unknown as jest.Mocked<CombatOrchestratorService>;

        combatManagerMock = {
            updateTurnDuration: jest.fn(),
            updateTurnTimeRemaining: jest.fn(),
        } as unknown as jest.Mocked<CombatManager>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatTimerService,
                { provide: EventBusService, useValue: eventBusMock },
                { provide: CombatOrchestratorService, useValue: combatOrchestratorMock },
                { provide: CombatManager, useValue: combatManagerMock },
            ],
        }).compile();

        service = module.get<CombatTimerService>(CombatTimerService);

        // Mock Jest timers
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.clearAllMocks();
        jest.clearAllTimers();
        jest.useRealTimers();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('startTimer', () => {
        it('should start a new timer for a combat', () => {
            // Act
            const result = service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(true);
            expect(combatOrchestratorMock.generateCombatKey).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatManagerMock.updateTurnDuration).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, STANDARD_TURN_DURATION);
            expect(combatManagerMock.updateTurnTimeRemaining).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, STANDARD_TURN_DURATION);
        });

        it('should not start a timer if one already exists for the combat', () => {
            // Arrange - Start a timer first
            service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Reset all mocks to clear the first call
            jest.clearAllMocks();

            // Act - Try to start the same timer again
            const result = service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(false);
            expect(combatOrchestratorMock.generateCombatKey).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatOrchestratorMock.getCombat).not.toHaveBeenCalled();
            expect(combatManagerMock.updateTurnDuration).not.toHaveBeenCalled();
            expect(combatManagerMock.updateTurnTimeRemaining).not.toHaveBeenCalled();
        });

        it('should not start a timer if combat does not exist', () => {
            // Arrange
            combatOrchestratorMock.getCombat.mockReturnValueOnce(null);

            // Act
            const result = service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(false);
            expect(combatOrchestratorMock.generateCombatKey).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatManagerMock.updateTurnDuration).not.toHaveBeenCalled();
            expect(combatManagerMock.updateTurnTimeRemaining).not.toHaveBeenCalled();
        });

        it('should use shorter turn duration when player has no evasion attempts left', () => {
            // Arrange
            combatOrchestratorMock.getCombat.mockReturnValueOnce(mockCombatStateNoEvasion);

            // Act
            const result = service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(true);
            expect(combatManagerMock.updateTurnDuration).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, NO_EVASION_TURN_DURATION);
            expect(combatManagerMock.updateTurnTimeRemaining).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, NO_EVASION_TURN_DURATION);
        });
    });

    describe('stopTimer', () => {
        it('should stop an existing timer', () => {
            // Arrange - Create a timer first
            service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Clear mocks to reset counts
            jest.clearAllMocks();

            // Act - Stop the timer we just created
            const result = service.stopTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(true);
            expect(combatOrchestratorMock.generateCombatKey).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
        });

        it('should return false if no timer exists', () => {
            // Act - Try to stop a timer that doesn't exist
            const result = service.stopTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(false);
            expect(combatOrchestratorMock.generateCombatKey).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
        });
    });

    describe('getRemainingTime', () => {
        it('should return the remaining time for a combat', () => {
            // Arrange
            const mockTimeRemaining = 3;
            const mockCombatWithRemainingTime = {
                ...mockCombatState,
                combatTurn: {
                    ...mockCombatState.combatTurn,
                    turnTimeRemaining: mockTimeRemaining,
                },
            };
            combatOrchestratorMock.getCombat.mockReturnValueOnce(mockCombatWithRemainingTime);

            // Act
            const result = service.getRemainingTime(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(mockTimeRemaining);
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
        });

        it('should return null if combat does not exist', () => {
            // Arrange
            combatOrchestratorMock.getCombat.mockReturnValueOnce(null);

            // Act
            const result = service.getRemainingTime(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBeNull();
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
        });
    });

    describe('cleanupCombatTimers', () => {
        it('should cleanup timers for a specific combat', () => {
            // Arrange - Create a timer first
            service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            jest.spyOn(service, 'stopTimer');

            // Act
            const result = service.cleanupCombatTimers(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(true);
            expect(service.stopTimer).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
        });
    });

    describe('cleanupAllTimers', () => {
        it('should cleanup all timers', () => {
            // Arrange - Create multiple timers
            service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID); // First timer
            service.startTimer(CHANNEL_ID, 'other-attacker', DEFENDER_ID); // Second timer

            // Clear mocks to reset counts
            jest.clearAllMocks();

            // Act
            service.cleanupAllTimers();
        });

        it('should handle case with no timers', () => {
            // Make sure there are no timers
            service.cleanupAllTimers();
            
            // Clear mocks
            jest.clearAllMocks();
            
            // Call again with no timers to clean up
            service.cleanupAllTimers();
            
            // No assertions needed - just verifying it doesn't throw an error
        });
    });

    // Direct tests of private methods
    describe('private methods', () => {
        it('should correctly determine turn duration based on evasion attempts', () => {
            // Arrange
            const combatWithEvasion = { ...mockCombatState };
            const combatWithNoEvasion = { ...mockCombatStateNoEvasion };

            // Act
            const durationWithEvasion = (service as any).determineTurnDuration(combatWithEvasion);
            const durationWithNoEvasion = (service as any).determineTurnDuration(combatWithNoEvasion);

            // Assert
            expect(durationWithEvasion).toBe(STANDARD_TURN_DURATION);
            expect(durationWithNoEvasion).toBe(NO_EVASION_TURN_DURATION);
        });

        it('should emit timer expired event with correct payload', () => {
            // Arrange - Clear any previous calls
            jest.clearAllMocks();

            // Act
            (service as any).emitTimerExpiredEvent(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            const expectedEvent: CombatTimerExpiredEvent = {
                type: TimerEventType.CombatTimerExpired,
                channelId: CHANNEL_ID,
                attackerId: ATTACKER_ID,
                defenderId: DEFENDER_ID,
            };
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.CombatTimerExpired, expectedEvent);
        });

        it('should handle setup next turn when combat exists', () => {
            // Arrange
            combatOrchestratorMock.getCombat.mockReturnValueOnce(mockCombatState);
            jest.spyOn(service as any, 'determineTurnDuration').mockReturnValueOnce(STANDARD_TURN_DURATION);
            
            // Act
            (service as any).setupNextTurn(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Assert
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatManagerMock.updateTurnDuration).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, STANDARD_TURN_DURATION);
            expect(combatManagerMock.updateTurnTimeRemaining).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, STANDARD_TURN_DURATION);
        });

        it('should decrement time remaining correctly', () => {
            // Arrange
            const initialTime = 5;
            const expectedTime = 4;
            const mockCombatWithTime = {
                ...mockCombatState,
                combatTurn: {
                    ...mockCombatState.combatTurn,
                    turnTimeRemaining: initialTime,
                },
            };
            jest.clearAllMocks();
            
            // Act
            const result = (service as any).decrementTimeRemaining(
                CHANNEL_ID, 
                ATTACKER_ID, 
                DEFENDER_ID, 
                mockCombatWithTime
            );
            
            // Assert
            expect(result).toBe(expectedTime);
            expect(combatManagerMock.updateTurnTimeRemaining).toHaveBeenCalledWith(
                CHANNEL_ID, 
                ATTACKER_ID, 
                DEFENDER_ID, 
                expectedTime
            );
        });

        it('should emit timer update event with correct payload', () => {
            // Arrange
            const turnTimeRemaining = 3;
            jest.clearAllMocks();
            
            // Act
            (service as any).emitTimerUpdateEvent(CHANNEL_ID, turnTimeRemaining);
            
            // Assert
            const expectedUpdateEvent: CombatTimerUpdateEvent = {
                type: TimerEventType.CombatTimerUpdate,
                channelId: CHANNEL_ID,
                turnTimeRemaining,
            };
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.CombatTimerUpdate, expectedUpdateEvent);
        });

        it('should handle timer expiration and set up next turn', () => {
            // Arrange
            jest.clearAllMocks();
            jest.spyOn(service as any, 'emitTimerExpiredEvent');
            jest.spyOn(service as any, 'setupNextTurn');
            
            // Act
            (service as any).handleTimerExpiration(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Assert
            expect((service as any).emitTimerExpiredEvent).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect((service as any).setupNextTurn).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
        });

        it('should test tickTimer execution', () => {
            // Arrange
            const mockCombatWithTime = {
                ...mockCombatState,
                combatTurn: {
                    ...mockCombatState.combatTurn,
                    turnTimeRemaining: 2, // Will become 1 after decrement
                },
            };
            
            combatOrchestratorMock.getCombat.mockReturnValueOnce(mockCombatWithTime);
            
            // Create spies
            const decrementSpy = jest.spyOn(service as any, 'decrementTimeRemaining')
                .mockReturnValueOnce(1); // Return 1 to avoid triggering expiration
            
            const emitUpdateSpy = jest.spyOn(service as any, 'emitTimerUpdateEvent');
            
            // Act
            (service as any).tickTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Assert
            expect(decrementSpy).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, mockCombatWithTime);
            expect(emitUpdateSpy).toHaveBeenCalledWith(CHANNEL_ID, 1);
            
            // Cleanup
            decrementSpy.mockRestore();
            emitUpdateSpy.mockRestore();
        });

        it('should handle timer expiration when time reaches zero', () => {
            // Arrange
            const mockCombatWithTime = {
                ...mockCombatState,
                combatTurn: {
                    ...mockCombatState.combatTurn,
                    turnTimeRemaining: 1, // Will become 0 after decrement
                },
            };
            
            combatOrchestratorMock.getCombat.mockReturnValueOnce(mockCombatWithTime);
            
            // Create spies
            const decrementSpy = jest.spyOn(service as any, 'decrementTimeRemaining')
                .mockReturnValueOnce(0); // Return 0 to trigger expiration
            
            const handleExpirationSpy = jest.spyOn(service as any, 'handleTimerExpiration');
            
            // Act
            (service as any).tickTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Assert
            expect(decrementSpy).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, mockCombatWithTime);
            expect(handleExpirationSpy).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Cleanup
            decrementSpy.mockRestore();
            handleExpirationSpy.mockRestore();
        });

        it('should stop timer if combat no longer exists during setup next turn', () => {
            // Arrange
            combatOrchestratorMock.getCombat.mockReturnValueOnce(null);
            const stopTimerSpy = jest.spyOn(service, 'stopTimer');
            
            // Act
            (service as any).setupNextTurn(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Assert
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(stopTimerSpy).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatManagerMock.updateTurnDuration).not.toHaveBeenCalled();
            expect(combatManagerMock.updateTurnTimeRemaining).not.toHaveBeenCalled();
            
            // Cleanup
            stopTimerSpy.mockRestore();
        });

        it('should stop timer if combat no longer exists during tick timer', () => {
            // Arrange
            combatOrchestratorMock.getCombat.mockReturnValueOnce(null);
            const stopTimerSpy = jest.spyOn(service, 'stopTimer');
            
            // Act
            (service as any).tickTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Assert
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(stopTimerSpy).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Cleanup
            stopTimerSpy.mockRestore();
        });
    });

    describe('onModuleDestroy', () => {
        it('should cleanup all timers when module is destroyed', () => {
            // Arrange
            // Start a timer to ensure there's something to clean up
            service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            const cleanupSpy = jest.spyOn(service, 'cleanupAllTimers');

            // Act
            service.onModuleDestroy();

            // Assert
            expect(cleanupSpy).toHaveBeenCalled();
        });
    });

    // Additional tests to improve coverage
    describe('constructor', () => {
        it('should initialize properly', () => {
            // This test ensures the constructor is counted in coverage
            expect(service).toBeDefined();
            expect((service as any).timers).toBeDefined();
            expect((service as any).eventBus).toBeDefined();
            expect((service as any).combatOrchestrator).toBeDefined();
            expect((service as any).combatManager).toBeDefined();
        });
    });

    describe('stopTimer edge cases', () => {
        it('should handle clearing an empty timer object properly', () => {
            // Create a timer just to ensure the key exists
            service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Mock setup
            const originalClearInterval = global.clearInterval;
            let clearIntervalCalled = false;
            
            // Replace clearInterval to verify it's called
            global.clearInterval = jest.fn(() => {
                clearIntervalCalled = true;
            });
            
            try {
                // Stop the timer
                const result = service.stopTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
                
                // Assert
                expect(result).toBe(true);
                expect(clearIntervalCalled).toBe(true);
            } finally {
                // Restore
                global.clearInterval = originalClearInterval;
            }
        });
    });

    describe('determineTurnDuration edge cases', () => {
        it('should handle combat with undefined evasion attempts', () => {
            // Arrange
            const incompleteCombat = {
                ...mockCombatState,
                evasionAttemptsLeft: {}
            };
            
            // Act
            const result = (service as any).determineTurnDuration(incompleteCombat);
            
            // Assert
            expect(result).toBe(NO_EVASION_TURN_DURATION); // Should default to no evasion
        });
    });

    describe('the anonymous setInterval callback function', () => {
        it('should directly call tickTimer with correct parameters', () => {
            // Mock tickTimer to verify it's called by the callback
            const tickTimerSpy = jest.spyOn(service as any, 'tickTimer');
            
            // Simulate storing the callback
            let callbackFunction: Function;
            jest.spyOn(global, 'setInterval').mockImplementationOnce((cb: any) => {
                callbackFunction = cb;
                return 12345 as unknown as NodeJS.Timeout;
            });
            
            // Start the timer, which will capture our callback
            service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Make sure the callback was captured
            expect(callbackFunction!).toBeDefined();
            
            // Reset the spy to verify the next call
            tickTimerSpy.mockClear();
            
            // Manually execute the callback function
            callbackFunction!();
            
            // Verify tickTimer was called with correct parameters
            expect(tickTimerSpy).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            
            // Cleanup
            tickTimerSpy.mockRestore();
        });
    });
});
