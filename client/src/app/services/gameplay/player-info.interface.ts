import { Attribute } from '@shared/enums/attribute.enum';
import { Avatar } from '@shared/enums/avatar.enum';
import { DiceType } from '@shared/enums/dice-type.enum';

export interface PlayerIdentity {
    id: string;
    name: string;
    avatar: Avatar;
}

export interface PlayerAttributes {
    attributes: Record<Attribute, number>;
    maxAttributes: Record<Attribute, number>;
    diceType: DiceType;
}

export interface PlayerStatus {
    movementPoints: number;
    actionPoints: number;
    combatsWon: number;
}

export interface PlayerState {
    isActive: boolean;
    isOrganizer: boolean;
    hasAbandoned: boolean;
}

export interface PlayerInfo extends PlayerIdentity, PlayerAttributes, PlayerStatus, PlayerState {}
