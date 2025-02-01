import { Validators } from '@angular/forms';
import { Character } from '@app/interfaces/character';

export const ATTRIBUTE_DESCRIPTIONS: Record<keyof Character['attributes'], string> = {
    health: 'La quantité de points de vie du personnage.',
    speed: 'La rapidité avec laquelle le personnage peut agir.',
    attack: "La puissance d'attaque du personnage.",
    defense: 'La capacité de réduire les dégâts reçus.',
};

export const CHARACTER_NAME_VALIDATORS = [
    Validators.required,
    Validators.minLength(4),
    Validators.maxLength(10),
    Validators.pattern(/^[a-zA-Z0-9-]{4,10}$/),
];

export const BUTTON_TITLES = {
    attack: "Si vous choisissez l'attaque, vous obtiendrez un bonus de dé 1-6 pour votre choix, et le dé 1-4 pour l'autre attribut.",
    defense: "Si vous choisissez la défense, vous obtiendrez un bonus de dé 1-6 pour votre choix, et le dé 1-4 pour l'autre attribut.",
};
