/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { DEFAULT_DICE_SIDES } from '@app/constants/journal-messages.constants';
import { DiceRolls } from '@app/interfaces/combat/dice.interface';
import { CombatAction, CombatActionCompletedEventDto, CombatActionType } from '@common/dtos/combat-event.dto';
import { CombatDataMapperService } from './combat-data-mapper.service';

fdescribe('CombatDataMapperService', () => {
    let service: CombatDataMapperService;

    const createMockEventDto = (overrides: Partial<CombatActionCompletedEventDto> = {}): CombatActionCompletedEventDto => {
        return {
            channelId: 'channel-123',
            attackerId: 'attacker-123',
            defenderId: 'defender-456',
            actionTaken: CombatAction.Attack,
            isSuccessful: true,
            actionType: CombatActionType.Manual,
            attackerRoll: { value: 3, sides: 4 },
            defenderRoll: { value: 2, sides: 4 },
            attackerTotal: 8,
            defenderTotal: 6,
            ...overrides,
        };
    };

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [CombatDataMapperService],
        });
        service = TestBed.inject(CombatDataMapperService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('mapToDiceRolls', () => {
        it('should map CombatActionCompletedEventDto to DiceRolls with all fields present', () => {
            // Arrange
            const mockEventDto = createMockEventDto();
            const expectedResult: DiceRolls = {
                attackerRoll: 3,
                defenderRoll: 2,
                attackerSides: 4,
                defenderSides: 4,
                attackerTotal: 8,
                defenderTotal: 6,
                attackerBase: 5, // attackerTotal - attackerRoll = 8 - 3 = 5
                defenderBase: 4, // defenderTotal - defenderRoll = 6 - 2 = 4
            };

            // Act
            const result = service.mapToDiceRolls(mockEventDto);

            // Assert
            expect(result).toEqual(expectedResult);
        });

        it('should handle missing attackerRoll correctly', () => {
            // Arrange
            const mockEventDto = createMockEventDto({
                attackerRoll: undefined,
                attackerTotal: 5,
            });
            const expectedResult: DiceRolls = {
                attackerRoll: 0,
                defenderRoll: 2,
                attackerSides: DEFAULT_DICE_SIDES,
                defenderSides: 4,
                attackerTotal: 5,
                defenderTotal: 6,
                attackerBase: 5, // attackerTotal - attackerRoll = 5 - 0 = 5
                defenderBase: 4, // defenderTotal - defenderRoll = 6 - 2 = 4
            };

            // Act
            const result = service.mapToDiceRolls(mockEventDto);

            // Assert
            expect(result).toEqual(expectedResult);
        });

        it('should handle missing defenderRoll correctly', () => {
            // Arrange
            const mockEventDto = createMockEventDto({
                defenderRoll: undefined,
                defenderTotal: 5,
            });
            const expectedResult: DiceRolls = {
                attackerRoll: 3,
                defenderRoll: 0,
                attackerSides: 4,
                defenderSides: DEFAULT_DICE_SIDES,
                attackerTotal: 8,
                defenderTotal: 5,
                attackerBase: 5, // attackerTotal - attackerRoll = 8 - 3 = 5
                defenderBase: 5, // defenderTotal - defenderRoll = 5 - 0 = 5
            };

            // Act
            const result = service.mapToDiceRolls(mockEventDto);

            // Assert
            expect(result).toEqual(expectedResult);
        });

        it('should handle missing attackerTotal correctly', () => {
            // Arrange
            const mockEventDto = createMockEventDto({
                attackerTotal: undefined,
            });
            const expectedResult: DiceRolls = {
                attackerRoll: 3,
                defenderRoll: 2,
                attackerSides: 4,
                defenderSides: 4,
                attackerTotal: 0,
                defenderTotal: 6,
                attackerBase: -3, // attackerTotal - attackerRoll = 0 - 3 = -3
                defenderBase: 4, // defenderTotal - defenderRoll = 6 - 2 = 4
            };

            // Act
            const result = service.mapToDiceRolls(mockEventDto);

            // Assert
            expect(result).toEqual(expectedResult);
        });

        it('should handle missing defenderTotal correctly', () => {
            // Arrange
            const mockEventDto = createMockEventDto({
                defenderTotal: undefined,
            });
            const expectedResult: DiceRolls = {
                attackerRoll: 3,
                defenderRoll: 2,
                attackerSides: 4,
                defenderSides: 4,
                attackerTotal: 8,
                defenderTotal: 0,
                attackerBase: 5, // attackerTotal - attackerRoll = 8 - 3 = 5
                defenderBase: -2, // defenderTotal - defenderRoll = 0 - 2 = -2
            };

            // Act
            const result = service.mapToDiceRolls(mockEventDto);

            // Assert
            expect(result).toEqual(expectedResult);
        });

        it('should handle all missing values correctly', () => {
            // Arrange
            const mockEventDto = createMockEventDto({
                attackerRoll: undefined,
                defenderRoll: undefined,
                attackerTotal: undefined,
                defenderTotal: undefined,
            });
            const expectedResult: DiceRolls = {
                attackerRoll: 0,
                defenderRoll: 0,
                attackerSides: DEFAULT_DICE_SIDES,
                defenderSides: DEFAULT_DICE_SIDES,
                attackerTotal: 0,
                defenderTotal: 0,
                attackerBase: 0, // attackerTotal - attackerRoll = 0 - 0 = 0
                defenderBase: 0, // defenderTotal - defenderRoll = 0 - 0 = 0
            };

            // Act
            const result = service.mapToDiceRolls(mockEventDto);

            // Assert
            expect(result).toEqual(expectedResult);
        });

        it('should handle undefined roll value but defined sides', () => {
            // Arrange
            const mockEventDto = createMockEventDto({
                attackerRoll: { value: null as unknown as number, sides: 6 },
                defenderRoll: { value: null as unknown as number, sides: 8 },
            });
            const expectedResult: DiceRolls = {
                attackerRoll: 0,
                defenderRoll: 0,
                attackerSides: 6,
                defenderSides: 8,
                attackerTotal: 8,
                defenderTotal: 6,
                attackerBase: 8, // attackerTotal - attackerRoll = 8 - 0 = 8
                defenderBase: 6, // defenderTotal - defenderRoll = 6 - 0 = 6
            };

            // Act
            const result = service.mapToDiceRolls(mockEventDto);

            // Assert
            expect(result).toEqual(expectedResult);
        });

        it('should handle defined roll value but undefined sides', () => {
            // Arrange
            const mockEventDto = createMockEventDto({
                attackerRoll: { value: 4, sides: null as unknown as number },
                defenderRoll: { value: 3, sides: null as unknown as number },
            });
            const expectedResult: DiceRolls = {
                attackerRoll: 4,
                defenderRoll: 3,
                attackerSides: DEFAULT_DICE_SIDES,
                defenderSides: DEFAULT_DICE_SIDES,
                attackerTotal: 8,
                defenderTotal: 6,
                attackerBase: 4, // attackerTotal - attackerRoll = 8 - 4 = 4
                defenderBase: 3, // defenderTotal - defenderRoll = 6 - 3 = 3
            };

            // Act
            const result = service.mapToDiceRolls(mockEventDto);

            // Assert
            expect(result).toEqual(expectedResult);
        });
    });
});
