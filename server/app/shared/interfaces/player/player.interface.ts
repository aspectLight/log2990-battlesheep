import { Position } from '@app/shared/interfaces/common/position.interface';

export enum AttributeType {
    Health = 'health',
    Speed = 'speed',
    Attack = 'attack',
    Defense = 'defense',
}

export enum CharacterType {
    Warrior = 'warrior',
    Mage = 'mage',
    Rogue = 'rogue',
}

export interface AttributeValue {
    current: number;
    max: number;
}

export interface Character {
    type: CharacterType;
    name: string;
    attributes: Record<AttributeType, AttributeValue>;
}

export interface Player {
    id: string;
    name: string;
    character: Character;
    spawnPosition: Position;
    currentPosition: Position;
    movementPoints: number;
    isAdmin: boolean;
}
