/* eslint-disable @typescript-eslint/no-magic-numbers */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { CombatFactory } from './combat-factory.service';

describe('CombatFactory', () => {
    let service: CombatFactory;
    let playerManagerMock: jest.Mocked<PlayerManager>;

    // Test constants
    const MAX_EVASION_ATTEMPTS = 2;
    const DICE_SIDES = 6;
    const DEFAULT_TURN_DURATION = 5;

    const CHANNEL_ID = 'test-channel';
    const ATTACKER_ID = 'attacker-id';
    const DEFENDER_ID = 'defender-id';

    const mockAttacker: SessionParticipant = {
        id: ATTACKER_ID,
        name: 'Attacker',
        spawnPoint: { row: 0, col: 0 },
        position: { row: 1, col: 1 },
        avatar: Avatar.RedWarrior,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 3,
            [Attribute.Speed]: 8,
        },
        maxAttributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 3,
            [Attribute.Speed]: 8,
        },
        hasAbandoned: false,
        combatsWon: 0,
        actionsPerRound: 1,
        inventory: [],
    };

    const mockDefender: SessionParticipant = {
        id: DEFENDER_ID,
        name: 'Defender',
        spawnPoint: { row: 0, col: 0 },
        position: { row: 2, col: 2 },
        avatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Defense,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 4,
            [Attribute.Defense]: 4,
            [Attribute.Speed]: 6,
        },
        maxAttributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 4,
            [Attribute.Defense]: 4,
            [Attribute.Speed]: 6,
        },
        hasAbandoned: false,
        combatsWon: 0,
        actionsPerRound: 1,
        inventory: [],
    };

    beforeEach(async () => {
        // Create mock for PlayerManager
        playerManagerMock = {
            getPlayer: jest.fn(),
        } as any;

        const module: TestingModule = await Test.createTestingModule({
            providers: [CombatFactory, { provide: PlayerManager, useValue: playerManagerMock }],
        }).compile();

        service = module.get<CombatFactory>(CombatFactory);
    });

    afterEach(() => {
        jest.clearAllMocks();
        jest.restoreAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createCombat', () => {
        it('should create a new combat state when both players exist', () => {
            // Arrange
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return mockAttacker;
                if (playerId === DEFENDER_ID) return mockDefender;
                return null;
            });

            // Act
            const result = service.createCombat(ATTACKER_ID, DEFENDER_ID, CHANNEL_ID);

            // Assert
            expect(result).not.toBeNull();
            expect(result.attackerId).toBe(ATTACKER_ID);
            expect(result.defenderId).toBe(DEFENDER_ID);
            expect(result.channelId).toBe(CHANNEL_ID);

            // Check evasion attempts
            expect(result.evasionAttemptsLeft[ATTACKER_ID]).toBe(MAX_EVASION_ATTEMPTS);
            expect(result.evasionAttemptsLeft[DEFENDER_ID]).toBe(MAX_EVASION_ATTEMPTS);

            // Check combat turn - attacker should go first due to higher speed (8 > 6)
            expect(result.combatTurn.currentAttackerId).toBe(ATTACKER_ID);
            expect(result.combatTurn.turnDuration).toBe(DEFAULT_TURN_DURATION);
            expect(result.combatTurn.turnTimeRemaining).toBe(DEFAULT_TURN_DURATION - 1);
        });

        it('should return null when attacker does not exist', () => {
            // Arrange
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return null;
                if (playerId === DEFENDER_ID) return mockDefender;
                return null;
            });

            // Act
            const result = service.createCombat(ATTACKER_ID, DEFENDER_ID, CHANNEL_ID);

            // Assert
            expect(result).toBeNull();
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);
        });

        it('should return null when defender does not exist', () => {
            // Arrange
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return mockAttacker;
                if (playerId === DEFENDER_ID) return null;
                return null;
            });

            // Act
            const result = service.createCombat(ATTACKER_ID, DEFENDER_ID, CHANNEL_ID);

            // Assert
            expect(result).toBeNull();
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID);
        });

        it('should set defender as first attacker when defender has higher speed', () => {
            // Arrange
            // Create a modified defender with higher speed
            const fasterDefender = {
                ...mockDefender,
                attributes: {
                    ...mockDefender.attributes,
                    [Attribute.Speed]: 10, // Higher than attacker's speed of 8
                },
            };

            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return mockAttacker;
                if (playerId === DEFENDER_ID) return fasterDefender;
                return null;
            });

            // Act
            const result = service.createCombat(ATTACKER_ID, DEFENDER_ID, CHANNEL_ID);

            // Assert
            expect(result).not.toBeNull();
            expect(result.combatTurn.currentAttackerId).toBe(DEFENDER_ID);
        });
    });

    describe('determineFirstAttacker', () => {
        it('should select attacker when attacker has higher speed', () => {
            // Arrange - Using default mock participants where attacker has speed 8 and defender has speed 6

            // Act
            const result = (service as any).determineFirstAttacker(mockAttacker, mockDefender);

            // Assert
            expect(result).toBe(ATTACKER_ID);
        });

        it('should select defender when defender has higher speed', () => {
            // Arrange
            const fasterDefender = {
                ...mockDefender,
                attributes: {
                    ...mockDefender.attributes,
                    [Attribute.Speed]: 10, // Higher than attacker's speed of 8
                },
            };

            // Act
            const result = (service as any).determineFirstAttacker(mockAttacker, fasterDefender);

            // Assert
            expect(result).toBe(DEFENDER_ID);
        });

        it('should select attacker when speeds are equal', () => {
            // Arrange
            const defenderWithEqualSpeed = {
                ...mockDefender,
                attributes: {
                    ...mockDefender.attributes,
                    [Attribute.Speed]: mockAttacker.attributes[Attribute.Speed], // Equal speeds
                },
            };

            // Act
            const result = (service as any).determineFirstAttacker(mockAttacker, defenderWithEqualSpeed);

            // Assert
            expect(result).toBe(ATTACKER_ID); // Attacker wins on tie (>= check)
        });
    });

    describe('rollDice', () => {
        it('should return a random number between 1 and DICE_SIDES', () => {
            // Arrange
            jest.spyOn(Math, 'random').mockReturnValue(0.5);

            // Act
            const result = (service as any).rollDice();

            // Assert
            expect(result).toBe(4); // 0.5 * 6 + 1 = 4 (rounded)
        });

        it('should return different values on consecutive calls', () => {
            // Restore the mock to allow actual randomness
            jest.spyOn(Math, 'random').mockRestore();

            // Act
            const results = new Set();
            const numberOfRolls = 10;

            for (let i = 0; i < numberOfRolls; i++) {
                results.add((service as any).rollDice());
            }

            // Assert - This might occasionally fail due to true randomness,
            // but the probability of all 10 rolls being the same value is extremely low
            expect(results.size).toBeGreaterThan(1);
        });

        it('should return values within the expected range', () => {
            // Restore the mock to allow actual randomness
            jest.spyOn(Math, 'random').mockRestore();

            // Act
            const results = [];
            const numberOfRolls = 100;

            for (let i = 0; i < numberOfRolls; i++) {
                results.push((service as any).rollDice());
            }

            // Assert
            const allWithinRange = results.every((value) => value >= 1 && value <= DICE_SIDES);
            expect(allWithinRange).toBe(true);
        });
    });
});
