import { Attribute } from '@shared/enums/attribute.enum';
import { Avatar } from '@shared/enums/avatar.enum';
import { DiceType } from '@shared/enums/dice-type.enum';

/**
 * Player identity information
 */
export interface PlayerIdentityDto {
    id: string;
    name: string;
    avatar: Avatar;
}

/**
 * Player attribute information
 */
export interface PlayerAttributesDto {
    attributes: Record<Attribute, number>;
    maxAttributes: Record<Attribute, number>;
    diceType: DiceType;
}

/**
 * Player status information
 */
export interface PlayerStatusDto {
    movementPoints: number;
    actionPoints: number;
    combatsWon: number;
}

/**
 * Player state information
 */
export interface PlayerStateDto {
    isActive: boolean;
    isOrganizer: boolean;
    hasAbandoned: boolean;
}

/**
 * Complete player information
 */
export interface PlayerInfoDto extends PlayerIdentityDto, PlayerAttributesDto, PlayerStatusDto, PlayerStateDto {}
