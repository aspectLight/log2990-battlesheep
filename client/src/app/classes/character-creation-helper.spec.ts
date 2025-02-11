import { TestBed } from '@angular/core/testing';
import { INIT_CHARACTER } from '@app/constants/init-character.const';
import { Character } from '@client/src/app/interfaces/character.interface';
import { CharacterCreationHelper } from './character-creation-helper';

describe('CharacterCreationHelper', () => {
    let service: CharacterCreationHelper;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(CharacterCreationHelper);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should initialize a character with a unique id', () => {
        const character = service.initCharacter();
        expect(character.id).toBeTruthy();
        expect(character.id).not.toEqual(INIT_CHARACTER.id);
    });

    it('should set the character name', () => {
        const character: Character = service.initCharacter();
        const updatedCharacter = service.setCharacterName(character, 'New_Name');
        expect(updatedCharacter.name).toBe('New_Name');
        expect(updatedCharacter.id).toBe(character.id);
    });

    it('should set an attribute on the character', () => {
        const HEALTH_VALUE = 4;

        const character: Character = service.initCharacter();
        const updatedCharacter = service.setAttribute(character, 'health', HEALTH_VALUE);

        expect(updatedCharacter.attributes.health).toBe(HEALTH_VALUE);
        expect(updatedCharacter.id).toBe(character.id);
    });

    it('should set the character choice', () => {
        const character: Character = service.initCharacter();
        const updatedCharacter = service.setChoice(character, 'attack');
        expect(updatedCharacter.choice).toBe('attack');
        expect(updatedCharacter.id).toBe(character.id);
    });

    it('should set the character imageId', () => {
        const character: Character = service.initCharacter();
        const updatedCharacter = service.setCharacterImage(character, 'new-image-id');
        expect(updatedCharacter.imageId).toBe('new-image-id');
        expect(updatedCharacter.id).toBe(character.id);
    });
});
