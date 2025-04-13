/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { CHARACTER_NAME_CONSTRAINTS } from '@app/constants/character-config.constants';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { CharacterBuilderService } from './character-builder.service';

fdescribe('CharacterBuilderService', () => {
    let service: CharacterBuilderService;
    let avatarAvailabilityServiceSpy: jasmine.SpyObj<AvatarAvailabilityService>;

    // Constants to avoid magic numbers
    const DEFAULT_ATTRIBUTE_VALUE = 4;
    const TEST_ATTRIBUTE_VALUE = 10;
    const TEST_ATTRIBUTE_VALUE_ALT = 8;
    const TEST_HEALTH_VALUE = 10;
    const TEST_SPEED_VALUE = 11;
    const TEST_ATTACK_VALUE = 12;
    const TEST_DEFENSE_VALUE = 13;

    beforeEach(() => {
        avatarAvailabilityServiceSpy = jasmine.createSpyObj('AvatarAvailabilityService', ['isAvatarAvailable']);
        avatarAvailabilityServiceSpy.isAvatarAvailable.and.returnValue(true);

        TestBed.configureTestingModule({
            providers: [{ provide: AvatarAvailabilityService, useValue: avatarAvailabilityServiceSpy }],
        });
        service = TestBed.inject(CharacterBuilderService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('Initial state', () => {
        it('should initialize with default character', () => {
            const character = service.getCurrentCharacter();
            expect(character.name).toBe('');
            expect(character.avatar).toBeNull();
            expect(character.attributeModifier).toBeNull();
            expect(character.attributes[Attribute.Health]).toBe(DEFAULT_ATTRIBUTE_VALUE);
            expect(character.attributes[Attribute.Speed]).toBe(DEFAULT_ATTRIBUTE_VALUE);
            expect(character.attributes[Attribute.Attack]).toBe(DEFAULT_ATTRIBUTE_VALUE);
            expect(character.attributes[Attribute.Defense]).toBe(DEFAULT_ATTRIBUTE_VALUE);
        });

        it('should initialize with character not locked', () => {
            expect(service.isCharacterLocked()).toBeFalsy();
        });

        it('should initialize with vitality attribute not selected', () => {
            expect(service.isVitalityAttributeSelected()).toBeFalsy();
        });

        it('should initialize with combat attribute not selected', () => {
            expect(service.isCombatAttributeSelected()).toBeFalsy();
        });

        it('should initialize with invalid name', () => {
            expect(service.isNameValid()).toBeFalsy();
        });

        it('should initialize with invalid character', () => {
            expect(service.isCharacterValid()).toBeFalsy();
        });
    });

    describe('createCharacter', () => {
        it('should create a character with given name and avatar', () => {
            const character = service.createCharacter('TestName', Avatar.RedWarrior);
            expect(character.name).toBe('TestName');
            expect(character.avatar).toBe(Avatar.RedWarrior);
            expect(service.name()).toBe('TestName');
            expect(service.avatar()).toBe(Avatar.RedWarrior);
        });

        it('should not create a character if character is locked', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            service.lockCharacter();

            const originalCharacter = service.getCurrentCharacter();
            const newCharacter = service.createCharacter('NewName', Avatar.RedWarrior);

            expect(newCharacter).toEqual(originalCharacter);
            expect(service.name()).toBe('ValidName');
            expect(service.avatar()).toBe(Avatar.BlueArcher);
        });
    });

    describe('updateAttribute', () => {
        it('should update an attribute value', () => {
            service.updateAttribute(Attribute.Health, TEST_ATTRIBUTE_VALUE);
            expect(service.healthAttribute()).toBe(TEST_ATTRIBUTE_VALUE);
        });

        it('should not update an attribute if character is locked', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.updateAttribute(Attribute.Health, TEST_ATTRIBUTE_VALUE_ALT);
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            service.lockCharacter();

            service.updateAttribute(Attribute.Health, TEST_ATTRIBUTE_VALUE);
            expect(service.healthAttribute()).toBe(TEST_ATTRIBUTE_VALUE_ALT);
        });
    });

    describe('setAttributeModifier', () => {
        it('should set attribute modifier', () => {
            service.setAttributeModifier(Attribute.Attack);
            expect(service.attributeModifier()).toBe(Attribute.Attack);
            expect(service.isCombatAttributeSelected()).toBeTruthy();
        });

        it('should set combat attribute selected to false when modifier is null', () => {
            service.setAttributeModifier(Attribute.Attack);
            expect(service.isCombatAttributeSelected()).toBeTruthy();
            service.setAttributeModifier(null);
            expect(service.attributeModifier()).toBeNull();
            expect(service.isCombatAttributeSelected()).toBeFalsy();
        });

        it('should not set attribute modifier if character is locked', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setAttributeModifier(Attribute.Attack);
            service.setVitalityAttributeSelected(true);
            service.lockCharacter();
            service.setAttributeModifier(Attribute.Defense);
            expect(service.attributeModifier()).toBe(Attribute.Attack);
        });
    });

    describe('setVitalityAttributeSelected', () => {
        it('should set vitality attribute selected', () => {
            service.setVitalityAttributeSelected(true);
            expect(service.isVitalityAttributeSelected()).toBeTruthy();
        });

        it('should not set vitality attribute selected if character is locked', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            service.lockCharacter();
            service.setVitalityAttributeSelected(false);
            expect(service.isVitalityAttributeSelected()).toBeTruthy();
        });
    });

    describe('updateAvatar', () => {
        it('should update avatar', () => {
            service.updateAvatar(Avatar.RedWarrior);
            expect(service.avatar()).toBe(Avatar.RedWarrior);
        });

        it('should not update avatar if character is locked', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            service.lockCharacter();
            service.updateAvatar(Avatar.RedWarrior);
            expect(service.avatar()).toBe(Avatar.BlueArcher);
        });
    });

    describe('updateName', () => {
        it('should update name', () => {
            service.updateName('NewName');
            expect(service.name()).toBe('NewName');
        });

        it('should not update name if character is locked', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            service.lockCharacter();
            service.updateName('NewName');
            expect(service.name()).toBe('ValidName');
        });
    });

    describe('lockCharacter', () => {
        it('should lock character if valid', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            service.lockCharacter();
            expect(service.isCharacterLocked()).toBeTruthy();
        });

        it('should not lock character if name is invalid', () => {
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            service.lockCharacter();
            expect(service.isCharacterLocked()).toBeFalsy();
        });

        it('should not lock character if vitality attribute is not selected', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setAttributeModifier(Attribute.Attack);
            service.lockCharacter();
            expect(service.isCharacterLocked()).toBeFalsy();
        });

        it('should not lock character if combat attribute is not selected', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setVitalityAttributeSelected(true);
            service.lockCharacter();
            expect(service.isCharacterLocked()).toBeFalsy();
        });
    });

    describe('unlockCharacter', () => {
        it('should unlock character', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            service.lockCharacter();
            service.unlockCharacter();
            expect(service.isCharacterLocked()).toBeFalsy();
        });
    });

    describe('resetCharacter', () => {
        it('should reset character to default state', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.updateAttribute(Attribute.Health, TEST_HEALTH_VALUE);
            service.updateAttribute(Attribute.Speed, TEST_SPEED_VALUE);
            service.updateAttribute(Attribute.Attack, TEST_ATTACK_VALUE);
            service.updateAttribute(Attribute.Defense, TEST_DEFENSE_VALUE);
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            service.lockCharacter();

            service.resetCharacter();

            const character = service.getCurrentCharacter();
            expect(character.name).toBe('');
            expect(character.avatar).toBeNull();
            expect(character.attributeModifier).toBeNull();
            expect(character.attributes[Attribute.Health]).toBe(DEFAULT_ATTRIBUTE_VALUE);
            expect(character.attributes[Attribute.Speed]).toBe(DEFAULT_ATTRIBUTE_VALUE);
            expect(character.attributes[Attribute.Attack]).toBe(DEFAULT_ATTRIBUTE_VALUE);
            expect(character.attributes[Attribute.Defense]).toBe(DEFAULT_ATTRIBUTE_VALUE);
            expect(service.isCharacterLocked()).toBeFalsy();
            expect(service.isVitalityAttributeSelected()).toBeFalsy();
            expect(service.isCombatAttributeSelected()).toBeFalsy();
        });
    });

    describe('getCharacterCreationParams', () => {
        it('should return character creation params', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.updateAttribute(Attribute.Health, TEST_HEALTH_VALUE);
            service.updateAttribute(Attribute.Speed, TEST_SPEED_VALUE);
            service.updateAttribute(Attribute.Attack, TEST_ATTACK_VALUE);
            service.updateAttribute(Attribute.Defense, TEST_DEFENSE_VALUE);
            service.setAttributeModifier(Attribute.Attack);

            const params = service.getCharacterCreationParams('player1');
            expect(params.playerId).toBe('player1');
            expect(params.name).toBe('ValidName');
            expect(params.avatar).toBe(Avatar.BlueArcher);
            expect(params.attributeModifier).toBe(Attribute.Attack);
            expect(params.attributes[Attribute.Health]).toBe(TEST_HEALTH_VALUE);
            expect(params.attributes[Attribute.Speed]).toBe(TEST_SPEED_VALUE);
            expect(params.attributes[Attribute.Attack]).toBe(TEST_ATTACK_VALUE);
            expect(params.attributes[Attribute.Defense]).toBe(TEST_DEFENSE_VALUE);
        });

        it('should use Health as default attribute modifier when none is selected', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            const params = service.getCharacterCreationParams('player1');
            expect(params.attributeModifier).toBe(Attribute.Health);
        });

        it('should throw error if avatar is not available', () => {
            avatarAvailabilityServiceSpy.isAvatarAvailable.and.returnValue(false);
            service.createCharacter('ValidName', Avatar.BlueArcher);
            expect(() => service.getCharacterCreationParams('player1')).toThrowError();
        });
    });

    describe('getName validation', () => {
        it('should validate name length', () => {
            const tooShortName = 'A';
            const validName = 'ValidName';
            const tooLongName = 'A'.repeat(CHARACTER_NAME_CONSTRAINTS.maxLength + 1);

            service.updateName(tooShortName);
            expect(service.isNameValid()).toBeFalsy();

            service.updateName(validName);
            expect(service.isNameValid()).toBeTruthy();

            service.updateName(tooLongName);
            expect(service.isNameValid()).toBeFalsy();
        });

        it('should validate name pattern', () => {
            const invalidNameSpecialChars = 'Invalid@Name';
            const validName = 'ValidName';

            service.updateName(invalidNameSpecialChars);
            expect(service.isNameValid()).toBeFalsy();

            service.updateName(validName);
            expect(service.isNameValid()).toBeTruthy();
        });

        it('should provide name validation parts', () => {
            // Spy on the method
            const getNameValidationPartsSpy = spyOn(service, 'getNameValidationParts').and.callThrough();

            // Using exact values based on the constraints
            const tooShortName = 'AB'; // 2 chars, below min of 3
            const validName = 'ValidName'; // Valid name with proper length and chars
            const invalidNameSpecialChars = 'Invalid!'; // Contains special char
            const tooLongName = 'ABCDEFGHIJK'; // 11 chars, above max of 10

            // Test too short name
            let validationParts = service.getNameValidationParts(tooShortName);
            expect(getNameValidationPartsSpy).toHaveBeenCalledWith(tooShortName);
            expect(validationParts).toEqual({
                lengthValid: false,
                patternValid: true,
            });

            // Test valid name
            validationParts = service.getNameValidationParts(validName);
            expect(getNameValidationPartsSpy).toHaveBeenCalledWith(validName);
            expect(validationParts).toEqual({
                lengthValid: true,
                patternValid: true,
            });

            // Test invalid special chars
            validationParts = service.getNameValidationParts(invalidNameSpecialChars);
            expect(getNameValidationPartsSpy).toHaveBeenCalledWith(invalidNameSpecialChars);
            expect(validationParts).toEqual({
                lengthValid: true,
                patternValid: false,
            });

            // Test too long name
            validationParts = service.getNameValidationParts(tooLongName);
            expect(getNameValidationPartsSpy).toHaveBeenCalledWith(tooLongName);
            expect(validationParts).toEqual({
                lengthValid: false,
                patternValid: true,
            });
        });

        it('should correctly match pattern validation with the CHARACTER_NAME_CONSTRAINTS pattern', () => {
            // Test valid patterns
            expect(CHARACTER_NAME_CONSTRAINTS.pattern.test('ValidName')).toBe(true);
            expect(CHARACTER_NAME_CONSTRAINTS.pattern.test('123')).toBe(true);
            expect(CHARACTER_NAME_CONSTRAINTS.pattern.test('abc-123')).toBe(true);

            // Test invalid patterns
            expect(CHARACTER_NAME_CONSTRAINTS.pattern.test('Invalid!')).toBe(false);
            expect(CHARACTER_NAME_CONSTRAINTS.pattern.test('Invalid@Name')).toBe(false);
            expect(CHARACTER_NAME_CONSTRAINTS.pattern.test('Invalid Name')).toBe(false); // Space is not allowed

            // Verify the implementation matches the constraints
            expect(service.getNameValidationParts('ValidName').patternValid).toBe(true);
            expect(service.getNameValidationParts('Invalid!').patternValid).toBe(false);
        });
    });

    describe('isCharacterValid', () => {
        it('should validate character when all requirements are met', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            avatarAvailabilityServiceSpy.isAvatarAvailable.and.returnValue(true);

            expect(service.isCharacterValid()).toBeTruthy();
        });

        it('should invalidate character when avatar is not available', () => {
            service.createCharacter('ValidName', Avatar.BlueArcher);
            service.setVitalityAttributeSelected(true);
            service.setAttributeModifier(Attribute.Attack);
            avatarAvailabilityServiceSpy.isAvatarAvailable.and.returnValue(false);

            expect(service.isCharacterValid()).toBeFalsy();
        });
    });
});
