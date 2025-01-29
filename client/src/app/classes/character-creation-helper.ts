import { Injectable } from '@angular/core';
import { INIT_CHARACTER } from '@app/constants/init-character.const';
import { Character } from '@app/interfaces/character';
import { nanoid } from 'nanoid';

@Injectable({
    providedIn: 'root',
})
export class CharacterCreationHelper {
    initCharacter(): Character {
        return { ...INIT_CHARACTER, id: nanoid() };
    }

    setCharacterName(character: Character, name: string): Character {
        return { ...character, name };
    }

    setAttribute(character: Character, attribute: keyof Character['attributes'], value: number): Character {
        return {
            ...character,
            attributes: {
                ...character.attributes,
                [attribute]: value,
            },
        };
    }

    setChoice(character: Character, chosenAttribute: 'attack' | 'defense'): Character {
        return {
            ...character,
            choice: chosenAttribute,
        };
    }

    setCharacterImage(character: Character, imageId: string): Character {
        return {
            ...character,
            imageId,
        };
    }
}
