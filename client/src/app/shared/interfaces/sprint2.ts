import { BoardState } from '@app/shared/interfaces/board/board.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { DiceType } from '@common/enums/dice-type.enum';
import { GameSize } from '@common/enums/game-size.enum';

export interface CharacterSessionBuilder {
    name: string;
    attributes: Record<Attribute, number>;
    avatar: Avatar;
    attributeModifier: Attribute | null;
}

export interface GameSessionBuilder {
    gameId?: string;
    characterCreation: CharacterSessionBuilder;
    accessCode: string;
}

export interface Player {
    readonly id: string;
    readonly name: string;
    position: Position;
    readonly avatar: Avatar;
}

export interface PlayerInfoDisplay {
    readonly name: string;
    readonly avatar: Avatar;
    readonly attributes: Record<Attribute, number>;
    readonly maxAttributes: Record<Attribute, number>;
    readonly diceType: DiceType;
    readonly movementPoints: number;
    readonly actionPoints: number;
}

export interface OpponentInfoDisplay {
    readonly id: string;
    readonly name: string;
    combatsWon: number;
    hasAbandoned: boolean;
}

export interface GameInfoDisplay {
    readonly size: GameSize;
    numberOfPlayers: number;
    currentPlayerName: string;
}

export interface GameInfo {
    size: GameSize;
    numberOfPlayers: number;
    activePlayerId: string;
}

export interface GameState {
    players: Player[];
    currentPlayerId: string | undefined;
    board: BoardState | undefined;
}

export enum PlayerState {
    IDLE = 'idle',
    MOVING = 'moving',
}
