import { GameSize } from '@common/enums/game-size.enum';
import { Attribute } from '@shared/enums/attribute.enum';
import { Avatar } from '@shared/enums/avatar.enum';
import { DiceType } from '@shared/enums/dice-type.enum';

export interface PlayerIdentityDto {
    id: string;
    name: string;
    avatar: Avatar;
}

export interface PlayerAttributesDto {
    attributes: Record<Attribute, number>;
    maxAttributes: Record<Attribute, number>;
    diceType: DiceType;
}

export interface PlayerStatusDto {
    movementPoints: number;
    actionPoints: number;
    combatsWon: number;
}

export interface PlayerStateDto {
    isActive: boolean;
    isOrganizer: boolean;
    hasAbandoned: boolean;
}

export interface PlayerInfoDto extends PlayerIdentityDto, PlayerAttributesDto, PlayerStatusDto, PlayerStateDto {}

export interface PlayerInfoDisplay {
    name: string;
    avatar: Avatar;
    attributes: Record<Attribute, number>;
    maxAttributes: Record<Attribute, number>;
    diceType: DiceType;
    isActive: boolean;
    movementPoints: number;
    actionPoints: number;
}

export interface OpponentInfoDisplay {
    name: string;
    combatsWon: number;
    isActive: boolean;
    isOrganizer: boolean;
    hasAbandoned: boolean;
}

export interface GameInfoDisplay {
    size: GameSize;
    numberOfPlayers: number;
    currentPlayerName: string;
}
