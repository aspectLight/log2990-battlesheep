import { CombatState } from '@app/modules/live-session/models/combat.model';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { Test, TestingModule } from '@nestjs/testing';
import { CombatManager } from './combat-manager.service';

describe('CombatManager', () => {
    let service: CombatManager;
    let combatOrchestratorMock: jest.Mocked<CombatOrchestratorService>;

    // Test constants
    const CHANNEL_ID = 'test-channel';
    const ATTACKER_ID = 'attacker-id';
    const DEFENDER_ID = 'defender-id';

    // Mock initial combat state
    const mockCombat: CombatState = {
        channelId: CHANNEL_ID,
        attackerId: ATTACKER_ID,
        defenderId: DEFENDER_ID,
        evasionAttemptsLeft: {
            [ATTACKER_ID]: 2,
            [DEFENDER_ID]: 2,
        },
        combatTurn: {
            currentAttackerId: ATTACKER_ID,
            turnDuration: 5,
            turnTimeRemaining: 5,
        },
    };

    beforeEach(async () => {
        // Create mock for CombatOrchestratorService
        combatOrchestratorMock = {
            updateCombat: jest.fn(),
            getCombat: jest.fn(),
            getPlayerCombat: jest.fn(),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any;

        const module: TestingModule = await Test.createTestingModule({
            providers: [CombatManager, { provide: CombatOrchestratorService, useValue: combatOrchestratorMock }],
        }).compile();

        service = module.get<CombatManager>(CombatManager);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('updateEvasionAttemptsLeft', () => {
        it('should update evasion attempts left for player', () => {
            // Arrange
            const newAttempts = 1;
            combatOrchestratorMock.updateCombat.mockImplementation((channelId, attackerId, defenderId, updater) => {
                const combat = { ...mockCombat };
                updater(combat);
                return true;
            });

            // Act
            const result = service.updateEvasionAttemptsLeft(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID, newAttempts);

            // Assert
            expect(result).toBe(true);
            expect(combatOrchestratorMock.updateCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));

            // Verify the updater function
            const updaterFn = combatOrchestratorMock.updateCombat.mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombat));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.evasionAttemptsLeft[ATTACKER_ID]).toBe(newAttempts);
        });
    });

    describe('decrementEvasionAttempts', () => {
        it('should decrement evasion attempts for player with positive attempts left', () => {
            // Arrange
            const initialAttempts = 2;
            const mockCombatWithAttempts = {
                ...mockCombat,
                evasionAttemptsLeft: {
                    [ATTACKER_ID]: initialAttempts,
                    [DEFENDER_ID]: 1,
                },
            };

            combatOrchestratorMock.updateCombat.mockImplementation((channelId, attackerId, defenderId, updater) => {
                const combat = JSON.parse(JSON.stringify(mockCombatWithAttempts));
                updater(combat);
                return true;
            });

            // Act
            const result = service.decrementEvasionAttempts(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID);

            // Assert
            expect(result).toBe(true);
            expect(combatOrchestratorMock.updateCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));

            // Verify the updater function
            const updaterFn = combatOrchestratorMock.updateCombat.mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombatWithAttempts));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.evasionAttemptsLeft[ATTACKER_ID]).toBe(initialAttempts - 1);
        });

        it('should not decrement evasion attempts when player has zero attempts left', () => {
            // Arrange
            const mockCombatWithNoAttempts = {
                ...mockCombat,
                evasionAttemptsLeft: {
                    [ATTACKER_ID]: 0,
                    [DEFENDER_ID]: 1,
                },
            };

            combatOrchestratorMock.updateCombat.mockImplementation((channelId, attackerId, defenderId, updater) => {
                const combat = JSON.parse(JSON.stringify(mockCombatWithNoAttempts));
                updater(combat);
                return true;
            });

            // Act
            const result = service.decrementEvasionAttempts(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID);

            // Assert
            expect(result).toBe(true);

            // Verify the updater function
            const updaterFn = combatOrchestratorMock.updateCombat.mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombatWithNoAttempts));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.evasionAttemptsLeft[ATTACKER_ID]).toBe(0); // Still 0
        });
    });

    describe('updateCombatState', () => {
        it('should update combat state with provided function', () => {
            // Arrange
            const NEW_VALUE = 'new-value';
            combatOrchestratorMock.updateCombat.mockReturnValue(true);

            // Act
            const result = service.updateCombatState(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, (state) => {
                state.channelId = NEW_VALUE;
            });

            // Assert
            expect(result).toBe(true);
            expect(combatOrchestratorMock.updateCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));
        });
    });

    describe('updateCurrentAttacker', () => {
        it('should update current attacker ID', () => {
            // Arrange
            const NEW_ATTACKER_ID = 'new-attacker';
            combatOrchestratorMock.updateCombat.mockImplementation((channelId, attackerId, defenderId, updater) => {
                const combat = { ...mockCombat };
                updater(combat);
                return true;
            });

            // Act
            const result = service.updateCurrentAttacker(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, NEW_ATTACKER_ID);

            // Assert
            expect(result).toBe(true);

            // Verify the updater function
            const updaterFn = combatOrchestratorMock.updateCombat.mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombat));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.combatTurn.currentAttackerId).toBe(NEW_ATTACKER_ID);
        });
    });

    describe('updateCombatTurn', () => {
        it('should update combat turn with new attacker ID', () => {
            // Arrange
            const NEW_ATTACKER_ID = 'new-attacker';

            // Mock updateCombatState
            jest.spyOn(service, 'updateCombatState').mockReturnValue(true);

            // Act
            const result = service.updateCombatTurn(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, NEW_ATTACKER_ID);

            // Assert
            expect(result).toBe(true);
            expect(service.updateCombatState).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));

            // Verify the updater function
            const updaterFn = (service.updateCombatState as jest.Mock).mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombat));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.combatTurn.currentAttackerId).toBe(NEW_ATTACKER_ID);
        });
    });

    describe('updateChannelId', () => {
        it('should update channel ID', () => {
            // Arrange
            const NEW_CHANNEL_ID = 'new-channel';

            // Mock updateCombatState
            jest.spyOn(service, 'updateCombatState').mockReturnValue(true);

            // Act
            const result = service.updateChannelId(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, NEW_CHANNEL_ID);

            // Assert
            expect(result).toBe(true);
            expect(service.updateCombatState).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));

            // Verify the updater function
            const updaterFn = (service.updateCombatState as jest.Mock).mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombat));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.channelId).toBe(NEW_CHANNEL_ID);
        });
    });

    describe('updateAttackerId', () => {
        it('should update attacker ID', () => {
            // Arrange
            const NEW_ATTACKER_ID = 'new-attacker';

            // Mock updateCombatState
            jest.spyOn(service, 'updateCombatState').mockReturnValue(true);

            // Act
            const result = service.updateAttackerId(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, NEW_ATTACKER_ID);

            // Assert
            expect(result).toBe(true);
            expect(service.updateCombatState).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));

            // Verify the updater function
            const updaterFn = (service.updateCombatState as jest.Mock).mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombat));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.attackerId).toBe(NEW_ATTACKER_ID);
        });
    });

    describe('updateDefenderId', () => {
        it('should update defender ID', () => {
            // Arrange
            const NEW_DEFENDER_ID = 'new-defender';

            // Mock updateCombatState
            jest.spyOn(service, 'updateCombatState').mockReturnValue(true);

            // Act
            const result = service.updateDefenderId(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, NEW_DEFENDER_ID);

            // Assert
            expect(result).toBe(true);
            expect(service.updateCombatState).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));

            // Verify the updater function
            const updaterFn = (service.updateCombatState as jest.Mock).mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombat));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.defenderId).toBe(NEW_DEFENDER_ID);
        });
    });

    describe('updateTurnDuration', () => {
        it('should update turn duration', () => {
            // Arrange
            const NEW_DURATION = 10;

            // Mock updateCombatState
            jest.spyOn(service, 'updateCombatState').mockReturnValue(true);

            // Act
            const result = service.updateTurnDuration(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, NEW_DURATION);

            // Assert
            expect(result).toBe(true);
            expect(service.updateCombatState).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));

            // Verify the updater function
            const updaterFn = (service.updateCombatState as jest.Mock).mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombat));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.combatTurn.turnDuration).toBe(NEW_DURATION);
        });
    });

    describe('updateTurnTimeRemaining', () => {
        it('should update turn time remaining', () => {
            // Arrange
            const NEW_TIME_REMAINING = 3;

            // Mock updateCombatState
            jest.spyOn(service, 'updateCombatState').mockReturnValue(true);

            // Act
            const result = service.updateTurnTimeRemaining(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, NEW_TIME_REMAINING);

            // Assert
            expect(result).toBe(true);
            expect(service.updateCombatState).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));

            // Verify the updater function
            const updaterFn = (service.updateCombatState as jest.Mock).mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombat));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.combatTurn.turnTimeRemaining).toBe(NEW_TIME_REMAINING);
        });
    });

    describe('decrementTurnTimeRemaining', () => {
        it('should decrement turn time remaining by default amount (1)', () => {
            // Arrange
            const INITIAL_TIME_REMAINING = 5;
            const mockCombatWithTime = {
                ...mockCombat,
                combatTurn: {
                    ...mockCombat.combatTurn,
                    turnTimeRemaining: INITIAL_TIME_REMAINING,
                },
            };

            // Mock updateCombatState
            jest.spyOn(service, 'updateCombatState').mockImplementation((channelId, attackerId, defenderId, updater) => {
                const combat = JSON.parse(JSON.stringify(mockCombatWithTime));
                updater(combat);
                return true;
            });

            // Act
            const result = service.decrementTurnTimeRemaining(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(true);
            expect(service.updateCombatState).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));

            // Verify the updater function
            const updaterFn = (service.updateCombatState as jest.Mock).mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombatWithTime));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.combatTurn.turnTimeRemaining).toBe(INITIAL_TIME_REMAINING - 1);
        });

        it('should decrement turn time remaining by specified amount', () => {
            // Arrange
            const INITIAL_TIME_REMAINING = 5;
            const DECREMENT_AMOUNT = 2;
            const mockCombatWithTime = {
                ...mockCombat,
                combatTurn: {
                    ...mockCombat.combatTurn,
                    turnTimeRemaining: INITIAL_TIME_REMAINING,
                },
            };

            // Mock updateCombatState
            jest.spyOn(service, 'updateCombatState').mockImplementation((channelId, attackerId, defenderId, updater) => {
                const combat = JSON.parse(JSON.stringify(mockCombatWithTime));
                updater(combat);
                return true;
            });

            // Act
            const result = service.decrementTurnTimeRemaining(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, DECREMENT_AMOUNT);

            // Assert
            expect(result).toBe(true);

            // Verify the updater function
            const updaterFn = (service.updateCombatState as jest.Mock).mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombatWithTime));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.combatTurn.turnTimeRemaining).toBe(INITIAL_TIME_REMAINING - DECREMENT_AMOUNT);
        });

        it('should not decrement below zero', () => {
            // Arrange
            const INITIAL_TIME_REMAINING = 1;
            const DECREMENT_AMOUNT = 5;
            const mockCombatWithTime = {
                ...mockCombat,
                combatTurn: {
                    ...mockCombat.combatTurn,
                    turnTimeRemaining: INITIAL_TIME_REMAINING,
                },
            };

            // Mock updateCombatState
            jest.spyOn(service, 'updateCombatState').mockImplementation((channelId, attackerId, defenderId, updater) => {
                const combat = JSON.parse(JSON.stringify(mockCombatWithTime));
                updater(combat);
                return true;
            });

            // Act
            const result = service.decrementTurnTimeRemaining(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, DECREMENT_AMOUNT);

            // Assert
            expect(result).toBe(true);

            // Verify the updater function
            const updaterFn = (service.updateCombatState as jest.Mock).mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombatWithTime));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.combatTurn.turnTimeRemaining).toBe(0);
        });
    });

    describe('updateHasPerformedAction', () => {
        it('should update hasPerformedAction flag', () => {
            // Arrange
            const NEW_VALUE = true;
            combatOrchestratorMock.updateCombat.mockImplementation((channelId, attackerId, defenderId, updater) => {
                const combat = { ...mockCombat };
                updater(combat);
                return true;
            });

            // Act
            const result = service.updateHasPerformedAction(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, NEW_VALUE);

            // Assert
            expect(result).toBe(true);
            expect(combatOrchestratorMock.updateCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, expect.any(Function));

            // Verify the updater function
            const updaterFn = combatOrchestratorMock.updateCombat.mock.calls[0][3];
            const mockCombatCopy = JSON.parse(JSON.stringify(mockCombat));
            updaterFn(mockCombatCopy);
            expect(mockCombatCopy.combatTurn.hasPerformedAction).toBe(NEW_VALUE);
        });
    });

    describe('getCombat', () => {
        it('should return combat from orchestrator', () => {
            // Arrange
            combatOrchestratorMock.getCombat.mockReturnValue(mockCombat);

            // Act
            const result = service.getCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(mockCombat);
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
        });
    });

    describe('getPlayerCombat', () => {
        it('should return player combat from orchestrator', () => {
            // Arrange
            combatOrchestratorMock.getPlayerCombat.mockReturnValue(mockCombat);

            // Act
            const result = service.getPlayerCombat(CHANNEL_ID, ATTACKER_ID);

            // Assert
            expect(result).toBe(mockCombat);
            expect(combatOrchestratorMock.getPlayerCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);
        });
    });
});
