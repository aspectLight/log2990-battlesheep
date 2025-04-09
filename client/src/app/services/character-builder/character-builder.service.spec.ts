// import { TestBed } from '@angular/core/testing';
// import { CHARACTER_NAME_MAX_LENGTH, CHARACTER_NAME_MIN_LENGTH } from '@app/constants/character-config.constants';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { CharacterBuilderService } from './character-builder.service';

// describe('CharacterBuilderService', () => {
//     let service: CharacterBuilderService;

//     // Constants to avoid magic numbers
//     const DEFAULT_ATTRIBUTE_VALUE = 4;
//     const TEST_ATTRIBUTE_VALUE = 10;
//     const TEST_ATTRIBUTE_VALUE_ALT = 8;
//     const TEST_HEALTH_VALUE = 10;
//     const TEST_SPEED_VALUE = 11;
//     const TEST_ATTACK_VALUE = 12;
//     const TEST_DEFENSE_VALUE = 13;

//     beforeEach(() => {
//         TestBed.configureTestingModule({});
//         service = TestBed.inject(CharacterBuilderService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('Initial state', () => {
//         it('should initialize with default character', () => {
//             const character = service.getCurrentCharacter();
//             expect(character.name).toBe('');
//             expect(character.avatar).toBe(Avatar.BlueArcher);
//             expect(character.attributeModifier).toBeNull();
//             expect(character.attributes[Attribute.Health]).toBe(DEFAULT_ATTRIBUTE_VALUE);
//             expect(character.attributes[Attribute.Speed]).toBe(DEFAULT_ATTRIBUTE_VALUE);
//             expect(character.attributes[Attribute.Attack]).toBe(DEFAULT_ATTRIBUTE_VALUE);
//             expect(character.attributes[Attribute.Defense]).toBe(DEFAULT_ATTRIBUTE_VALUE);
//         });

//         it('should initialize with character not locked', () => {
//             expect(service.isCharacterLocked()).toBeFalsy();
//         });

//         it('should initialize with vitality attribute not selected', () => {
//             expect(service.isVitalityAttributeSelected()).toBeFalsy();
//         });

//         it('should initialize with combat attribute not selected', () => {
//             expect(service.isCombatAttributeSelected()).toBeFalsy();
//         });

//         it('should initialize with invalid name', () => {
//             expect(service.isNameValid()).toBeFalsy();
//         });

//         it('should initialize with invalid character', () => {
//             expect(service.isCharacterValid()).toBeFalsy();
//         });
//     });

//     describe('createCharacter', () => {
//         it('should create a character with given name and avatar', () => {
//             const character = service.createCharacter('TestName', Avatar.RedWarrior);
//             expect(character.name).toBe('TestName');
//             expect(character.avatar).toBe(Avatar.RedWarrior);
//             expect(service.name()).toBe('TestName');
//             expect(service.avatar()).toBe(Avatar.RedWarrior);
//         });

//         it('should not create a character if character is locked', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             service.lockCharacter();

//             const originalCharacter = service.getCurrentCharacter();
//             const newCharacter = service.createCharacter('NewName', Avatar.RedWarrior);

//             expect(newCharacter).toEqual(originalCharacter);
//             expect(service.name()).toBe('ValidName');
//             expect(service.avatar()).toBe(Avatar.BlueArcher);
//         });
//     });

//     describe('updateAttribute', () => {
//         it('should update an attribute value', () => {
//             service.updateAttribute(Attribute.Health, TEST_ATTRIBUTE_VALUE);
//             expect(service.healthAttribute()).toBe(TEST_ATTRIBUTE_VALUE);
//         });

//         it('should not update an attribute if character is locked', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.updateAttribute(Attribute.Health, TEST_ATTRIBUTE_VALUE_ALT);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             service.lockCharacter();

//             service.updateAttribute(Attribute.Health, TEST_ATTRIBUTE_VALUE);
//             expect(service.healthAttribute()).toBe(TEST_ATTRIBUTE_VALUE_ALT);
//         });
//     });

//     describe('setAttributeModifier', () => {
//         it('should set attribute modifier', () => {
//             service.setAttributeModifier(Attribute.Attack);
//             expect(service.attributeModifier()).toBe(Attribute.Attack);
//             expect(service.isCombatAttributeSelected()).toBeTruthy();
//         });

//         it('should set combat attribute selected to false when modifier is null', () => {
//             service.setAttributeModifier(Attribute.Attack);
//             expect(service.isCombatAttributeSelected()).toBeTruthy();
//             service.setAttributeModifier(null);
//             expect(service.attributeModifier()).toBeNull();
//             expect(service.isCombatAttributeSelected()).toBeFalsy();
//         });

//         it('should not set attribute modifier if character is locked', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setAttributeModifier(Attribute.Attack);
//             service.setVitalityAttributeSelected(true);
//             service.lockCharacter();
//             service.setAttributeModifier(Attribute.Defense);
//             expect(service.attributeModifier()).toBe(Attribute.Attack);
//         });
//     });

//     describe('setVitalityAttributeSelected', () => {
//         it('should set vitality attribute selected', () => {
//             service.setVitalityAttributeSelected(true);
//             expect(service.isVitalityAttributeSelected()).toBeTruthy();
//         });

//         it('should not set vitality attribute selected if character is locked', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             service.lockCharacter();
//             service.setVitalityAttributeSelected(false);
//             expect(service.isVitalityAttributeSelected()).toBeTruthy();
//         });
//     });

//     describe('updateAvatar', () => {
//         it('should update avatar', () => {
//             service.updateAvatar(Avatar.RedWarrior);
//             expect(service.avatar()).toBe(Avatar.RedWarrior);
//         });

//         it('should not update avatar if character is locked', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             service.lockCharacter();
//             service.updateAvatar(Avatar.RedWarrior);
//             expect(service.avatar()).toBe(Avatar.BlueArcher);
//         });
//     });

//     describe('updateName', () => {
//         it('should update name', () => {
//             service.updateName('NewName');
//             expect(service.name()).toBe('NewName');
//         });

//         it('should not update name if character is locked', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             service.lockCharacter();
//             service.updateName('NewName');
//             expect(service.name()).toBe('ValidName');
//         });
//     });

//     describe('lockCharacter', () => {
//         it('should lock character if valid', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             service.lockCharacter();
//             expect(service.isCharacterLocked()).toBeTruthy();
//         });

//         it('should not lock character if name is invalid', () => {
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             service.lockCharacter();
//             expect(service.isCharacterLocked()).toBeFalsy();
//         });

//         it('should not lock character if vitality attribute is not selected', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setAttributeModifier(Attribute.Attack);
//             service.lockCharacter();
//             expect(service.isCharacterLocked()).toBeFalsy();
//         });

//         it('should not lock character if combat attribute is not selected', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(true);
//             service.lockCharacter();
//             expect(service.isCharacterLocked()).toBeFalsy();
//         });
//     });

//     describe('unlockCharacter', () => {
//         it('should unlock character', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             service.lockCharacter();
//             service.unlockCharacter();
//             expect(service.isCharacterLocked()).toBeFalsy();
//         });
//     });

//     describe('resetCharacter', () => {
//         it('should reset character to default values', () => {
//             service.createCharacter('ValidName', Avatar.RedWarrior);
//             service.updateAttribute(Attribute.Health, TEST_ATTRIBUTE_VALUE);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             service.lockCharacter();
//             service.resetCharacter();
//             const character = service.getCurrentCharacter();
//             expect(character.name).toBe('');
//             expect(character.avatar).toBe(Avatar.BlueArcher);
//             expect(character.attributeModifier).toBeNull();
//             expect(character.attributes[Attribute.Health]).toBe(DEFAULT_ATTRIBUTE_VALUE);
//             expect(service.isCharacterLocked()).toBeFalsy();
//             expect(service.isVitalityAttributeSelected()).toBeFalsy();
//             expect(service.isCombatAttributeSelected()).toBeFalsy();
//         });
//     });

//     describe('validateName', () => {
//         it('should validate name with minimum length', () => {
//             service.updateName('a'.repeat(CHARACTER_NAME_MIN_LENGTH));
//             expect(service.isNameValid()).toBeTruthy();
//         });

//         it('should validate name with maximum length', () => {
//             service.updateName('a'.repeat(CHARACTER_NAME_MAX_LENGTH));
//             expect(service.isNameValid()).toBeTruthy();
//         });

//         it('should not validate name with less than minimum length', () => {
//             service.updateName('a'.repeat(CHARACTER_NAME_MIN_LENGTH - 1));
//             expect(service.isNameValid()).toBeFalsy();
//         });

//         it('should not validate name with more than maximum length', () => {
//             service.updateName('a'.repeat(CHARACTER_NAME_MAX_LENGTH + 1));
//             expect(service.isNameValid()).toBeFalsy();
//         });

//         it('should validate name with valid characters', () => {
//             const testName = 'Valid-Name123';
//             service.updateName(testName);
//             expect(service.isNameValid()).toBeTruthy();
//         });

//         it('should not validate name with invalid characters', () => {
//             service.updateName('Invalid@Name#');
//             expect(service.isNameValid()).toBeFalsy();
//         });
//     });

//     describe('computed properties', () => {
//         it('should return correct name', () => {
//             service.updateName('TestName');
//             expect(service.name()).toBe('TestName');
//         });

//         it('should return correct avatar', () => {
//             service.updateAvatar(Avatar.RedWarrior);
//             expect(service.avatar()).toBe(Avatar.RedWarrior);
//         });

//         it('should return correct attribute modifier', () => {
//             service.setAttributeModifier(Attribute.Attack);
//             expect(service.attributeModifier()).toBe(Attribute.Attack);
//         });

//         it('should return correct health attribute', () => {
//             service.updateAttribute(Attribute.Health, TEST_HEALTH_VALUE);
//             expect(service.healthAttribute()).toBe(TEST_HEALTH_VALUE);
//         });

//         it('should return correct speed attribute', () => {
//             service.updateAttribute(Attribute.Speed, TEST_SPEED_VALUE);
//             expect(service.speedAttribute()).toBe(TEST_SPEED_VALUE);
//         });

//         it('should return correct attack attribute', () => {
//             service.updateAttribute(Attribute.Attack, TEST_ATTACK_VALUE);
//             expect(service.attackAttribute()).toBe(TEST_ATTACK_VALUE);
//         });

//         it('should return correct defense attribute', () => {
//             service.updateAttribute(Attribute.Defense, TEST_DEFENSE_VALUE);
//             expect(service.defenseAttribute()).toBe(TEST_DEFENSE_VALUE);
//         });

//         it('should return correct attributes', () => {
//             service.updateAttribute(Attribute.Health, TEST_HEALTH_VALUE);
//             service.updateAttribute(Attribute.Speed, TEST_SPEED_VALUE);
//             service.updateAttribute(Attribute.Attack, TEST_ATTACK_VALUE);
//             service.updateAttribute(Attribute.Defense, TEST_DEFENSE_VALUE);
//             const attributes = service.attributes();
//             expect(attributes[Attribute.Health]).toBe(TEST_HEALTH_VALUE);
//             expect(attributes[Attribute.Speed]).toBe(TEST_SPEED_VALUE);
//             expect(attributes[Attribute.Attack]).toBe(TEST_ATTACK_VALUE);
//             expect(attributes[Attribute.Defense]).toBe(TEST_DEFENSE_VALUE);
//         });

//         it('should return correct isCharacterValid when all conditions are met', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             expect(service.isCharacterValid()).toBeTruthy();
//         });

//         it('should return false for isCharacterValid when name is invalid', () => {
//             service.createCharacter('', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(Attribute.Attack);
//             expect(service.isCharacterValid()).toBeFalsy();
//         });

//         it('should return false for isCharacterValid when vitality attribute is not selected', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(false);
//             service.setAttributeModifier(Attribute.Attack);
//             expect(service.isCharacterValid()).toBeFalsy();
//         });

//         it('should return false for isCharacterValid when combat attribute is not selected', () => {
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setVitalityAttributeSelected(true);
//             service.setAttributeModifier(null);
//             expect(service.isCharacterValid()).toBeFalsy();
//         });
//     });

//     // Tests pour couvrir les lignes 44-53 dans getCharacterCreationParams
//     describe('getCharacterCreationParams', () => {
//         it('should throw error if character data is missing', () => {
//             // Forcer le signal de caractère à null
//             (service as unknown).characterSignal.set(null);
//             expect(() => service.getCharacterCreationParams('player1')).toThrowError('Character data is missing');
//         });

//         it('should throw error if avatar is not available', () => {
//             // Simuler que l'avatar n'est pas disponible
//             (service as unknown).avatarAvailabilityService = { isAvatarAvailable: () => false };
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             expect(() => service.getCharacterCreationParams('player1')).toThrowError('The selected avatar is already in use by another player');
//         });

//         it('should return correct character creation params when valid', () => {
//             (service as unknown).avatarAvailabilityService = { isAvatarAvailable: () => true };
//             service.createCharacter('ValidName', Avatar.BlueArcher);
//             service.setAttributeModifier(Attribute.Health);
//             const params = service.getCharacterCreationParams('player1');
//             expect(params.playerId).toBe('player1');
//             expect(params.name).toBe('ValidName');
//             expect(params.avatar).toBe(Avatar.BlueArcher);
//             expect(params.attributeModifier).toBe(Attribute.Health);
//             expect(params.attributes).toEqual(service.getCurrentCharacter().attributes);
//         });
//     });

//     // Test pour couvrir la ligne 173 dans getNameValidationParts
//     describe('getNameValidationParts', () => {
//         it('should return validation parts for a valid name', () => {
//             const parts = service.getNameValidationParts('Valid-Name');
//             expect(parts.lengthValid).toBeTrue();
//             expect(parts.patternValid).toBeTrue();
//         });

//         it('should return false for lengthValid if name is too short', () => {
//             const shortName = 'a'.repeat(CHARACTER_NAME_MIN_LENGTH - 1);
//             const parts = service.getNameValidationParts(shortName);
//             expect(parts.lengthValid).toBeFalse();
//         });

//         it('should return false for patternValid if name contains invalid characters', () => {
//             const parts = service.getNameValidationParts('Invalid@Name#');
//             expect(parts.patternValid).toBeFalse();
//         });
//     });
// });
