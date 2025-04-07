import { CombatEventType, PlayerEventType } from '@app/modules/live-session/events/event-types';
import { CombatCalculationService } from '@app/modules/live-session/services/combat-calculation/combat-calculation.service';
import { CombatManager } from '@app/modules/live-session/services/combat-manager/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { CombatActionType } from '@common/dtos/combat-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { CombatActionService } from './combat-action.service';

describe('CombatActionService', () => {
    let service: CombatActionService;

    // Create mock objects
    const eventBusMock = { emit: jest.fn() };
    const combatOrchestratorMock = { getPlayerCombat: jest.fn() };
    const playerManagerMock = {
        getPlayer: jest.fn(),
        updateAttributes: jest.fn().mockReturnValue(true),
    };
    const combatCalculationMock = { calculateAttack: jest.fn() };
    const combatManagerMock = {
        updateHasPerformedAction: jest.fn(),
        decrementEvasionAttempts: jest.fn(),
    };

    // Test constants
    const CHANNEL_ID = 'test-channel';
    const ATTACKER_ID = 'attacker-id';
    const DEFENDER_ID = 'defender-id';
    const DAMAGE = 5;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatActionService,
                { provide: EventBusService, useValue: eventBusMock },
                { provide: CombatOrchestratorService, useValue: combatOrchestratorMock },
                { provide: PlayerManager, useValue: playerManagerMock },
                { provide: CombatCalculationService, useValue: combatCalculationMock },
                { provide: CombatManager, useValue: combatManagerMock },
            ],
        }).compile();

        service = module.get<CombatActionService>(CombatActionService);

        // Reset mocks
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('attack', () => {
        const mockAttackerRoll = { value: 15, sides: 20 };
        const mockDefenderRoll = { value: 10, sides: 20 };

        const mockCombat = {
            attackerId: ATTACKER_ID,
            defenderId: DEFENDER_ID,
            channelId: CHANNEL_ID,
            evasionAttemptsLeft: { [ATTACKER_ID]: 2, [DEFENDER_ID]: 2 },
            combatTurn: { currentAttackerId: ATTACKER_ID, turnDuration: 30, turnTimeRemaining: 30 },
        };

        const mockAttacker = {
            id: ATTACKER_ID,
            attributes: { [Attribute.Health]: 20, [Attribute.Attack]: 5, [Attribute.Defense]: 3 },
        };

        const mockDefender = {
            id: DEFENDER_ID,
            attributes: { [Attribute.Health]: 10, [Attribute.Attack]: 4, [Attribute.Defense]: 2 },
        };

        const mockAttackResult = {
            isSuccessful: true,
            damage: DAMAGE,
            attackerRoll: mockAttackerRoll,
            defenderRoll: mockDefenderRoll,
            attackerTotal: 20,
            defenderTotal: 12,
        };

        it('should do nothing if combat does not exist', () => {
            // Arrange
            combatOrchestratorMock.getPlayerCombat.mockReturnValue(null);

            // Act
            service.attack(CHANNEL_ID, ATTACKER_ID);

            // Assert
            expect(combatOrchestratorMock.getPlayerCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);
            expect(playerManagerMock.getPlayer).not.toHaveBeenCalled();
            expect(combatCalculationMock.calculateAttack).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });

        it('should do nothing if attacker is not found', () => {
            // Arrange
            combatOrchestratorMock.getPlayerCombat.mockReturnValue(mockCombat);
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return null;
                if (playerId === DEFENDER_ID) return mockDefender;
                return null;
            });

            // Act
            service.attack(CHANNEL_ID, ATTACKER_ID);

            // Assert
            expect(combatOrchestratorMock.getPlayerCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);
            expect(combatCalculationMock.calculateAttack).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });

        it('should do nothing if defender is not found', () => {
            // Arrange
            combatOrchestratorMock.getPlayerCombat.mockReturnValue(mockCombat);
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return mockAttacker;
                if (playerId === DEFENDER_ID) return null;
                return null;
            });

            // Act
            service.attack(CHANNEL_ID, ATTACKER_ID);

            // Assert
            expect(combatOrchestratorMock.getPlayerCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID);
            expect(combatCalculationMock.calculateAttack).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });

        it('should handle manual attack success and update health', () => {
            // Arrange
            combatOrchestratorMock.getPlayerCombat.mockReturnValue(mockCombat);

            // We need to keep track of the updated player health
            const updatedDefender = {
                ...mockDefender,
                attributes: { ...mockDefender.attributes, [Attribute.Health]: mockDefender.attributes[Attribute.Health] - DAMAGE },
            };

            // First call returns both players, second call returns updated defender
            let getPlayerCallCount = 0;
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                getPlayerCallCount++;
                // For the first two calls (initial players lookup) return original players
                if (getPlayerCallCount <= 2) {
                    if (playerId === ATTACKER_ID) return mockAttacker;
                    if (playerId === DEFENDER_ID) return mockDefender;
                    return null;
                }
                // For the third call (health update lookup) return updated defender
                if (playerId === DEFENDER_ID) return updatedDefender;
                return null;
            });

            combatCalculationMock.calculateAttack.mockReturnValue(mockAttackResult);

            // Act
            service.attack(CHANNEL_ID, ATTACKER_ID, CombatActionType.Manual);

            // Assert
            expect(combatManagerMock.updateHasPerformedAction).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, true);
            expect(combatCalculationMock.calculateAttack).toHaveBeenCalledWith(mockAttacker, mockDefender, CHANNEL_ID);
            expect(playerManagerMock.updateAttributes).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID, {
                [Attribute.Health]: -DAMAGE,
            });
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                CombatEventType.AttackSuccess,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    attackerId: ATTACKER_ID,
                    defenderId: DEFENDER_ID,
                    actionType: CombatActionType.Manual,
                    attackerRoll: mockAttackerRoll,
                    defenderRoll: mockDefenderRoll,
                }),
            );
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                PlayerEventType.AttributeUpdated,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    playerId: DEFENDER_ID,
                    attributeType: Attribute.Health,
                    newValue: updatedDefender.attributes[Attribute.Health],
                }),
            );
        });

        it('should handle automatic attack miss', () => {
            // Arrange
            combatOrchestratorMock.getPlayerCombat.mockReturnValue(mockCombat);
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return mockAttacker;
                if (playerId === DEFENDER_ID) return mockDefender;
                return null;
            });

            const missResult = {
                isSuccessful: false,
                damage: 0,
                attackerRoll: mockAttackerRoll,
                defenderRoll: mockDefenderRoll,
                attackerTotal: 15,
                defenderTotal: 18,
            };

            combatCalculationMock.calculateAttack.mockReturnValue(missResult);

            // Act
            service.attack(CHANNEL_ID, ATTACKER_ID, CombatActionType.Automatic);

            // Assert
            expect(combatManagerMock.updateHasPerformedAction).not.toHaveBeenCalled(); // Automatic attacks don't update this
            expect(combatCalculationMock.calculateAttack).toHaveBeenCalledWith(mockAttacker, mockDefender, CHANNEL_ID);
            expect(playerManagerMock.updateAttributes).not.toHaveBeenCalled();
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                CombatEventType.AttackMiss,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    attackerId: ATTACKER_ID,
                    defenderId: DEFENDER_ID,
                    actionType: CombatActionType.Automatic,
                    attackerRoll: mockAttackerRoll,
                    defenderRoll: mockDefenderRoll,
                }),
            );
            expect(eventBusMock.emit).not.toHaveBeenCalledWith(PlayerEventType.AttributeUpdated, expect.anything());
        });

        it('should handle role reversal when defender initiates attack', () => {
            // Arrange
            // Defender initiating attack will have the roles swapped
            const reversedCombat = {
                attackerId: ATTACKER_ID,
                defenderId: DEFENDER_ID,
                channelId: CHANNEL_ID,
                evasionAttemptsLeft: { [ATTACKER_ID]: 2, [DEFENDER_ID]: 2 },
                combatTurn: { currentAttackerId: DEFENDER_ID, turnDuration: 30, turnTimeRemaining: 30 },
            };

            combatOrchestratorMock.getPlayerCombat.mockReturnValue(reversedCombat);
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return mockAttacker;
                if (playerId === DEFENDER_ID) return mockDefender;
                return null;
            });

            combatCalculationMock.calculateAttack.mockReturnValue(mockAttackResult);

            // Act - DEFENDER initiates attack
            service.attack(CHANNEL_ID, DEFENDER_ID);

            // Assert - Should swap attacker and defender roles
            expect(combatOrchestratorMock.getPlayerCombat).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID); // Now the attacker
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID); // Now the defender
            expect(combatCalculationMock.calculateAttack).toHaveBeenCalledWith(mockDefender, mockAttacker, CHANNEL_ID);
        });

        it('should not emit AttributeUpdated event if player is not found after health update', () => {
            // Arrange
            combatOrchestratorMock.getPlayerCombat.mockReturnValue(mockCombat);

            // First call for both players, second call returns null for defender
            playerManagerMock.getPlayer
                .mockImplementationOnce((channelId, playerId) => {
                    if (playerId === ATTACKER_ID) return mockAttacker;
                    if (playerId === DEFENDER_ID) return mockDefender;
                    return null;
                })
                .mockImplementationOnce((channelId, playerId) => {
                    if (playerId === ATTACKER_ID) return mockAttacker;
                    if (playerId === DEFENDER_ID) return mockDefender;
                    return null;
                })
                // eslint-disable-next-line no-unused-vars
                .mockImplementationOnce((channelId, playerId) => {
                    return null; // Defender not found after health update
                });

            combatCalculationMock.calculateAttack.mockReturnValue(mockAttackResult);

            // Act
            service.attack(CHANNEL_ID, ATTACKER_ID);

            // Assert
            expect(playerManagerMock.updateAttributes).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID, {
                [Attribute.Health]: -DAMAGE,
            });
            expect(eventBusMock.emit).toHaveBeenCalledWith(CombatEventType.AttackSuccess, expect.anything());
            expect(eventBusMock.emit).not.toHaveBeenCalledWith(PlayerEventType.AttributeUpdated, expect.anything());
        });
    });

    describe('evade', () => {
        const mockCombat = {
            attackerId: ATTACKER_ID,
            defenderId: DEFENDER_ID,
            channelId: CHANNEL_ID,
            evasionAttemptsLeft: { [ATTACKER_ID]: 2, [DEFENDER_ID]: 2 },
            combatTurn: { currentAttackerId: ATTACKER_ID, turnDuration: 30, turnTimeRemaining: 30 },
        };

        it('should do nothing if combat does not exist', () => {
            // Arrange
            combatOrchestratorMock.getPlayerCombat.mockReturnValue(null);

            // Act
            service.evade(CHANNEL_ID, ATTACKER_ID);

            // Assert
            expect(combatOrchestratorMock.getPlayerCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);
            expect(combatManagerMock.updateHasPerformedAction).not.toHaveBeenCalled();
            expect(combatManagerMock.decrementEvasionAttempts).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });

        it('should emit EvasionSuccess event when evasion is successful', () => {
            // Arrange
            combatOrchestratorMock.getPlayerCombat.mockReturnValue(mockCombat);

            // Mock Math.random to return value that ensures success
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.spyOn(Math, 'random').mockReturnValue(0.1); // Less than EVASION_SUCCESS_CHANCE (0.3)

            // Act
            service.evade(CHANNEL_ID, ATTACKER_ID);

            // Assert
            expect(combatOrchestratorMock.getPlayerCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);
            expect(combatManagerMock.updateHasPerformedAction).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, true);
            expect(combatManagerMock.decrementEvasionAttempts).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID);
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                CombatEventType.EvasionSuccess,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    playerId: ATTACKER_ID,
                    attackerId: ATTACKER_ID,
                    defenderId: DEFENDER_ID,
                    actionType: CombatActionType.Manual,
                }),
            );
        });

        it('should emit EvasionFailure event when evasion is unsuccessful', () => {
            // Arrange
            combatOrchestratorMock.getPlayerCombat.mockReturnValue(mockCombat);

            // Mock Math.random to return value that ensures failure
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.spyOn(Math, 'random').mockReturnValue(0.5); // Greater than EVASION_SUCCESS_CHANCE (0.3)

            // Act
            service.evade(CHANNEL_ID, ATTACKER_ID);

            // Assert
            expect(combatOrchestratorMock.getPlayerCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);
            expect(combatManagerMock.updateHasPerformedAction).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, true);
            expect(combatManagerMock.decrementEvasionAttempts).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID);
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                CombatEventType.EvasionFailure,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    playerId: ATTACKER_ID,
                    attackerId: ATTACKER_ID,
                    defenderId: DEFENDER_ID,
                    actionType: CombatActionType.Manual,
                }),
            );
        });
    });

    describe('updatePlayerHealth', () => {
        const mockDefender = {
            id: DEFENDER_ID,
            attributes: { [Attribute.Health]: 10, [Attribute.Attack]: 4, [Attribute.Defense]: 2 },
        };

        it('should update player health and emit event', () => {
            // Arrange
            playerManagerMock.getPlayer.mockReturnValue(mockDefender);

            // Act - Call the private method using prototype access
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).updatePlayerHealth(CHANNEL_ID, DEFENDER_ID, -DAMAGE);

            // Assert
            expect(playerManagerMock.updateAttributes).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID, {
                [Attribute.Health]: -DAMAGE,
            });
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                PlayerEventType.AttributeUpdated,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    playerId: DEFENDER_ID,
                    attributeType: Attribute.Health,
                    newValue: mockDefender.attributes[Attribute.Health],
                }),
            );
        });

        it('should not emit event if player is not found after update', () => {
            // Arrange
            playerManagerMock.getPlayer.mockReturnValue(null);

            // Act - Call the private method using prototype access
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).updatePlayerHealth(CHANNEL_ID, DEFENDER_ID, -DAMAGE);

            // Assert
            expect(playerManagerMock.updateAttributes).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID, {
                [Attribute.Health]: -DAMAGE,
            });
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });
    });
});
