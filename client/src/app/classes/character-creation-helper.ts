import { Injectable } from '@angular/core';
import { INIT_CHARACTER } from '@app/constants/init-character.const';
import { Character } from '@app/interfaces/character.interface';
import { nanoid } from 'nanoid';

@Injectable({
    providedIn: 'root',
})
export class CharacterCreationHelper {
    initCharacter(): Character {
        return { ...INIT_CHARACTER, id: this.generateCharacterId() };
    }

    updateCharacter(character: Character, updates: Partial<Character>): Character {
        return { ...character, ...updates };
    }

    setCharacterName(character: Character, name: string): Character {
        return this.updateCharacter(character, { name });
    }

    setAttribute(character: Character, attribute: keyof Character['attributes'], value: number): Character {
        return this.updateCharacter(character, {
            attributes: { ...character.attributes, [attribute]: value },
        });
    }

    setChoice(character: Character, chosenAttribute: 'attack' | 'defense'): Character {
        return this.updateCharacter(character, { choice: chosenAttribute });
    }

    setCharacterImage(character: Character, imageId: string): Character {
        return this.updateCharacter(character, { imageId });
    }

    private generateCharacterId(): string {
        return nanoid();
    }
}
