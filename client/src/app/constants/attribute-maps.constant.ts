import { Attribute, AttributeDetails } from '@app/interfaces/character.interface';

export const tooltipMap: { [key in Attribute]: string } = {
    health: '+2 Santé',
    speed: '+2 Vitesse',
    attack: '+1-6 Attaque, +1-4 Défense',
    defense: '+1-6 Défense, +1-4 Attaque',
};

export const ATTRIBUTE_DETAILS: Record<Attribute, AttributeDetails> = {
    health: {
        attribute: 'health',
        description: 'La quantite de points de vie du personal',
        iconUrl: 'assets/shared/images/icons/health--icon.png',
    },
    speed: {
        attribute: 'speed',
        description: 'La rapidite avec laquelle le personnage peut agir',
        iconUrl: 'assets/shared/images/icons/speed--icon.png',
    },
    attack: {
        attribute: 'attack',
        description: "La puissance d'attaque du personnage",
        iconUrl: 'assets/shared/images/icons/attack--icon.png',
        isChoice: true,
    },
    defense: {
        attribute: 'defense',
        description: 'La capacite de reduire les degats recus',
        iconUrl: 'assets/shared/images/icons/defense--icon.png',
        isChoice: true,
    },
};
