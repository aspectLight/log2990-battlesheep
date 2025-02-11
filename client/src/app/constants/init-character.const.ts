import { Character } from '@app/interfaces/character.interface';
import { nanoid } from 'nanoid';

export const INIT_CHARACTER: Character = {
    id: nanoid(),
    name: '',
    attributes: {
        health: 4,
        speed: 4,
        attack: 4,
        defense: 4,
    },
    imageId: '',
    choice: 'attack',
};
