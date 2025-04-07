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

            // Check that a timer was created in the service's timers object
            expect((service as unknown as CombatTimerServicePrivate).timers[COMBAT_KEY]).toBeDefined();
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
            expect((service as unknown as CombatTimerServicePrivate).timers[COMBAT_KEY]).toBeUndefined();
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

            // Check that a timer was created in the service's timers object
            expect((service as unknown as CombatTimerServicePrivate).timers[COMBAT_KEY]).toBeDefined();
        });
    });

    describe('stopTimer', () => {
        it('should stop an existing timer', () => {
            // Arrange - Create a timer first
            service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Store the timer ID to check it was removed
            const timerBeforeStop = (service as unknown as CombatTimerServicePrivate).timers[COMBAT_KEY];
            expect(timerBeforeStop).toBeDefined();

            // Clear mocks to reset counts
            jest.clearAllMocks();

            // Act - Stop the timer we just created
            const result = service.stopTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(true);
            expect(combatOrchestratorMock.generateCombatKey).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect((service as unknown as CombatTimerServicePrivate).timers[COMBAT_KEY]).toBeUndefined();
        });

        it('should return false if no timer exists', () => {
            // Act - Try to stop a timer that doesn't exist
            const result = service.stopTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(false);
            expect(combatOrchestratorMock.generateCombatKey).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect((service as unknown as CombatTimerServicePrivate).timers[COMBAT_KEY]).toBeUndefined();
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

            // Verify timers exist
            expect((service as unknown as CombatTimerServicePrivate).timers[COMBAT_KEY]).toBeDefined();
            expect((service as unknown as CombatTimerServicePrivate).timers[OTHER_COMBAT_KEY]).toBeDefined();

            // Clear mocks to reset counts
            jest.clearAllMocks();

            // Act
            service.cleanupAllTimers();

            // Assert - Timers should be removed
            expect(Object.keys((service as unknown as CombatTimerServicePrivate).timers)).toHaveLength(0);
        });
    });

    describe('tickTimer', () => {
        it('should update time remaining and emit update event', () => {
            // Arrange
            // Create a mock combat with time remaining
            const initialTimeRemaining = 3;
            const updatedTimeRemaining = 2;
            const mockCombatWithTime = {
                ...mockCombatState,
                combatTurn: {
                    ...mockCombatState.combatTurn,
                    turnTimeRemaining: initialTimeRemaining,
                },
            };

            // Mock to return the combat with time remaining
            combatOrchestratorMock.getCombat.mockReturnValueOnce(mockCombatWithTime);

            // Directly call the tickTimer method to avoid timer execution issues
            (service as unknown as CombatTimerServicePrivate).tickTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatManagerMock.updateTurnTimeRemaining).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, updatedTimeRemaining);

            // Check that timer update event was emitted with expected payload
            const expectedUpdateEvent: CombatTimerUpdateEvent = {
                type: TimerEventType.CombatTimerUpdate,
                channelId: CHANNEL_ID,
                turnTimeRemaining: updatedTimeRemaining,
            };
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.CombatTimerUpdate, expectedUpdateEvent);
        });

        it('should emit timer expired event and refresh timer when time reaches zero', () => {
            // Arrange
            // Create a mock combat with 1 second left
            const mockCombatWithTimeAlmostExpired = {
                ...mockCombatState,
                combatTurn: {
                    ...mockCombatState.combatTurn,
                    turnTimeRemaining: 1,
                },
            };

            // Mock multiple getCombat calls with different return values
            combatOrchestratorMock.getCombat
                .mockReturnValueOnce(mockCombatWithTimeAlmostExpired) // Initial call to get current time
                .mockReturnValueOnce(mockCombatState) // Check if combat still exists
                .mockReturnValueOnce(mockCombatState); // Get combat for determining next turn duration

            // Directly call the tickTimer method to avoid timer execution issues
            (service as unknown as CombatTimerServicePrivate).tickTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            // Check that time was updated to 0
            expect(combatManagerMock.updateTurnTimeRemaining).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, 0);

            // Check that timer update event was emitted with expected payload
            const expectedUpdateEvent: CombatTimerUpdateEvent = {
                type: TimerEventType.CombatTimerUpdate,
                channelId: CHANNEL_ID,
                turnTimeRemaining: 0,
            };
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.CombatTimerUpdate, expectedUpdateEvent);

            // Check that timer expired event was emitted with expected payload
            const expectedExpiredEvent: CombatTimerExpiredEvent = {
                type: TimerEventType.CombatTimerExpired,
                channelId: CHANNEL_ID,
                attackerId: ATTACKER_ID,
                defenderId: DEFENDER_ID,
            };
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.CombatTimerExpired, expectedExpiredEvent);

            // Check that turn duration and remaining time are updated for next turn
            expect(combatManagerMock.updateTurnDuration).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, STANDARD_TURN_DURATION);
            expect(combatManagerMock.updateTurnTimeRemaining).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, STANDARD_TURN_DURATION);
        });

        it('should stop timer if combat no longer exists during tick', () => {
            // Arrange
            // Start with a timer
            service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Mock getCombat to return null to simulate combat being removed
            combatOrchestratorMock.getCombat.mockReturnValueOnce(null);

            // Setup spy on stopTimer
            jest.spyOn(service, 'stopTimer');
            jest.clearAllMocks();

            // Directly call the tickTimer method
            (service as unknown as CombatTimerServicePrivate).tickTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(service.stopTimer).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatManagerMock.updateTurnTimeRemaining).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });

        it('should stop timer if combat no longer exists after timer expiration', () => {
            // Arrange
            const mockCombatWithTimeAlmostExpired = {
                ...mockCombatState,
                combatTurn: {
                    ...mockCombatState.combatTurn,
                    turnTimeRemaining: 1,
                },
            };

            // Setup multiple mock returns
            combatOrchestratorMock.getCombat
                .mockReturnValueOnce(mockCombatWithTimeAlmostExpired) // Initial call
                .mockReturnValueOnce(null); // Call after time expires - combat gone

            // Setup spy on stopTimer
            jest.spyOn(service, 'stopTimer');

            // Directly call the tickTimer method
            (service as unknown as CombatTimerServicePrivate).tickTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(service.stopTimer).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatManagerMock.updateTurnDuration).not.toHaveBeenCalled();
        });
    });

    describe('onModuleDestroy', () => {
        it('should cleanup all timers when module is destroyed', () => {
            // Arrange
            service.startTimer(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            jest.spyOn(service, 'cleanupAllTimers');

            // Act
            service.onModuleDestroy();

            // Assert
            expect(service.cleanupAllTimers).toHaveBeenCalled();
        });
    });
});
