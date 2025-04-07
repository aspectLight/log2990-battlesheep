/* eslint-disable @typescript-eslint/no-explicit-any */
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { Test, TestingModule } from '@nestjs/testing';
import { CombatOrchestratorService } from './combat-orchestrator.service';

describe('CombatOrchestratorService', () => {
    let service: CombatOrchestratorService;

    // Test constants
    const CHANNEL_ID = 'test-channel';
    const ATTACKER_ID = 'attacker-id';
    const DEFENDER_ID = 'defender-id';
    const PLAYER_ID = 'player-id';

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
        const module: TestingModule = await Test.createTestingModule({
            providers: [CombatOrchestratorService],
        }).compile();

        service = module.get<CombatOrchestratorService>(CombatOrchestratorService);
    });

    afterEach(() => {
        // Clear the combat registry between tests
        (service as any).combatRegistry = {};
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('generateCombatKey', () => {
        it('should generate a consistent key regardless of attacker/defender order', () => {
            // Act
            const key1 = service.generateCombatKey(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            const key2 = service.generateCombatKey(CHANNEL_ID, DEFENDER_ID, ATTACKER_ID);

            // Assert
            expect(key1).toBe(key2);
            expect(key1).toContain(CHANNEL_ID);
            expect(key1).toContain(ATTACKER_ID);
            expect(key1).toContain(DEFENDER_ID);
        });

        it('should sort player IDs alphabetically in the key', () => {
            // Arrange
            const lowerIdAlphabetically = 'a-player';
            const higherIdAlphabetically = 'z-player';

            // Act
            const key = service.generateCombatKey(CHANNEL_ID, higherIdAlphabetically, lowerIdAlphabetically);

            // Assert
            expect(key).toBe(`${CHANNEL_ID}:${lowerIdAlphabetically}:${higherIdAlphabetically}`);
        });
    });

    describe('addCombat', () => {
        it('should add combat to registry successfully', () => {
            // Act
            const result = service.addCombat(mockCombat);

            // Assert
            expect(result).toBe(true);
            expect(service.getCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID)).toEqual(mockCombat);
        });

        it('should return false when trying to add duplicate combat', () => {
            // Arrange
            service.addCombat(mockCombat);

            // Act
            const result = service.addCombat(mockCombat);

            // Assert
            expect(result).toBe(false);
        });

        it('should handle error during add combat operation', () => {
            // Arrange
            jest.spyOn(service as any, 'executeAddCombat').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act
            const result = service.addCombat(mockCombat);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('removeCombat', () => {
        it('should remove existing combat', () => {
            // Arrange
            service.addCombat(mockCombat);

            // Act
            const result = service.removeCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(true);
            expect(service.getCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID)).toBeNull();
        });

        it('should return false when combat does not exist', () => {
            // Act
            const result = service.removeCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(false);
        });

        it('should handle error during remove combat operation', () => {
            // Arrange
            service.addCombat(mockCombat);
            jest.spyOn(service as any, 'executeRemoveCombat').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act
            const result = service.removeCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getCombat', () => {
        it('should return combat when it exists', () => {
            // Arrange
            service.addCombat(mockCombat);

            // Act
            const result = service.getCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toEqual(mockCombat);
        });

        it('should return null when combat does not exist', () => {
            // Act
            const result = service.getCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBeNull();
        });
    });

    describe('getPlayerCombat', () => {
        it('should return combat when player is attacker', () => {
            // Arrange
            service.addCombat(mockCombat);

            // Act
            const result = service.getPlayerCombat(CHANNEL_ID, ATTACKER_ID);

            // Assert
            expect(result).toEqual(mockCombat);
        });

        it('should return combat when player is defender', () => {
            // Arrange
            service.addCombat(mockCombat);

            // Act
            const result = service.getPlayerCombat(CHANNEL_ID, DEFENDER_ID);

            // Assert
            expect(result).toEqual(mockCombat);
        });

        it('should return null when player is not in combat', () => {
            // Arrange
            service.addCombat(mockCombat);

            // Act
            const result = service.getPlayerCombat(CHANNEL_ID, PLAYER_ID);

            // Assert
            expect(result).toBeNull();
        });

        it('should return null when no combats exist', () => {
            // Act
            const result = service.getPlayerCombat(CHANNEL_ID, PLAYER_ID);

            // Assert
            expect(result).toBeNull();
        });
    });

    describe('updateCombat', () => {
        it('should update combat when it exists', () => {
            // Arrange
            service.addCombat(mockCombat);
            const newTurnTimeRemaining = 3;

            // Act
            const result = service.updateCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, (combat) => {
                combat.combatTurn.turnTimeRemaining = newTurnTimeRemaining;
            });

            // Assert
            expect(result).toBe(true);
            const updatedCombat = service.getCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(updatedCombat.combatTurn.turnTimeRemaining).toBe(newTurnTimeRemaining);
        });

        it('should return false when combat does not exist', () => {
            // Act
            const result = service.updateCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, (combat) => {
                combat.combatTurn.turnTimeRemaining = 3;
            });

            // Assert
            expect(result).toBe(false);
        });

        it('should handle error during update combat operation', () => {
            // Arrange
            service.addCombat(mockCombat);
            jest.spyOn(service as any, 'executeUpdateCombat').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act
            const result = service.updateCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, (combat) => {
                combat.combatTurn.turnTimeRemaining = 3;
            });

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('hasCombat', () => {
        it('should return true when combat exists', () => {
            // Arrange
            service.addCombat(mockCombat);

            // Act
            const result = service.hasCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false when combat does not exist', () => {
            // Act
            const result = service.hasCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('isPlayerInCombat', () => {
        it('should return true when player is attacker', () => {
            // Arrange
            service.addCombat(mockCombat);

            // Act
            const result = service.isPlayerInCombat(CHANNEL_ID, ATTACKER_ID);

            // Assert
            expect(result).toBe(true);
        });

        it('should return true when player is defender', () => {
            // Arrange
            service.addCombat(mockCombat);

            // Act
            const result = service.isPlayerInCombat(CHANNEL_ID, DEFENDER_ID);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false when player is not in combat', () => {
            // Arrange
            service.addCombat(mockCombat);

            // Act
            const result = service.isPlayerInCombat(CHANNEL_ID, PLAYER_ID);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false when no combats exist', () => {
            // Act
            const result = service.isPlayerInCombat(CHANNEL_ID, PLAYER_ID);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getAllCombats', () => {
        it('should return all combats in registry', () => {
            // Arrange
            service.addCombat(mockCombat);
            const secondCombat: CombatState = {
                ...mockCombat,
                channelId: 'channel-2',
            };
            service.addCombat(secondCombat);

            // Act
            const result = service.getAllCombats();

            // Assert
            expect(result).toHaveLength(2);
            expect(result).toContainEqual(mockCombat);
            expect(result).toContainEqual(secondCombat);
        });

        it('should return empty array when no combats exist', () => {
            // Act
            const result = service.getAllCombats();

            // Assert
            expect(result).toHaveLength(0);
        });
    });

    describe('getCombatCount', () => {
        it('should return correct count of combats', () => {
            // Arrange
            service.addCombat(mockCombat);
            const secondCombat: CombatState = {
                ...mockCombat,
                channelId: 'channel-2',
            };
            service.addCombat(secondCombat);

            // Act
            const result = service.getCombatCount();

            // Assert
            expect(result).toBe(2);
        });

        it('should return 0 when no combats exist', () => {
            // Act
            const result = service.getCombatCount();

            // Assert
            expect(result).toBe(0);
        });
    });

    describe('private methods', () => {
        describe('registerCombat', () => {
            it('should add combat to registry with correct key', () => {
                // Act
                (service as any).registerCombat(mockCombat);

                // Assert
                const key = service.generateCombatKey(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
                expect((service as any).combatRegistry[key]).toEqual(mockCombat);
            });
        });

        describe('executeAddCombat', () => {
            it('should return false when combat already exists', () => {
                // Arrange
                (service as any).registerCombat(mockCombat);

                // Act
                const result = (service as any).executeAddCombat(mockCombat);

                // Assert
                expect(result).toBe(false);
            });

            it('should register combat and return true when combat does not exist', () => {
                // Act
                const result = (service as any).executeAddCombat(mockCombat);

                // Assert
                expect(result).toBe(true);
                expect(service.getCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID)).toEqual(mockCombat);
            });
        });

        describe('executeRemoveCombat', () => {
            it('should return false when combat does not exist', () => {
                // Act
                const result = (service as any).executeRemoveCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

                // Assert
                expect(result).toBe(false);
            });

            it('should remove combat and return true when combat exists', () => {
                // Arrange
                (service as any).registerCombat(mockCombat);

                // Act
                const result = (service as any).executeRemoveCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);

                // Assert
                expect(result).toBe(true);
                expect(service.getCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID)).toBeNull();
            });
        });

        describe('executeUpdateCombat', () => {
            it('should return false when combat does not exist', () => {
                // Act
                // eslint-disable-next-line @typescript-eslint/no-empty-function
                const result = (service as any).executeUpdateCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, () => {});

                // Assert
                expect(result).toBe(false);
            });

            it('should update combat and return true when combat exists', () => {
                // Arrange
                (service as any).registerCombat(mockCombat);
                const newTurnTimeRemaining = 3;

                // Act
                const result = (service as any).executeUpdateCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, (combat) => {
                    combat.combatTurn.turnTimeRemaining = newTurnTimeRemaining;
                });

                // Assert
                expect(result).toBe(true);
                const updatedCombat = service.getCombat(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
                expect(updatedCombat.combatTurn.turnTimeRemaining).toBe(newTurnTimeRemaining);
            });
        });
    });
});
