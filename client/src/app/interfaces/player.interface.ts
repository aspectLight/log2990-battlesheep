import { FormControl } from '@angular/forms';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GridCoordinate, Position } from './game.interface';

export interface BaseParticipant {
    id: string;
    name: string;
}

export interface AvatarParticipant extends BaseParticipant {
    avatar: Avatar;
}

export interface AttributeParticipant extends BaseParticipant {
    attributes: Record<Attribute, number>;
}

export interface PositionParticipant extends BaseParticipant {
    position: Position | GridCoordinate;
}

export interface CompleteParticipant extends AvatarParticipant, AttributeParticipant {
    attributeModifier: Attribute;
}

export interface Player extends CompleteParticipant, PositionParticipant {
    spawnPoint: Position;
    maxAttributes: Record<Attribute, number>;
    combatsWon: number;
    hasAbandoned: boolean;
    actionsPerRound: number;
}

export interface SessionParticipant extends AttributeParticipant, PositionParticipant {
    hasAbandoned: boolean;
}

export interface BasicLobbyParticipant {
    readonly id: string;
}

export interface CompleteLobbyParticipant extends CompleteParticipant {}

export interface SimplePlayer extends AvatarParticipant, PositionParticipant {}

export interface CharacterCreationParams {
    readonly playerId: string;
    readonly name: string;
    readonly avatar: Avatar | null;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export interface CharacterSessionBuilder {
    name: string;
    attributes: Record<Attribute, number>;
    avatar: Avatar | null;
    attributeModifier: Attribute | null;
}

export interface AttributeMap {
    [Attribute.Health]: number;
    [Attribute.Speed]: number;
    [Attribute.Attack]: number;
    [Attribute.Defense]: number;
}

export interface NavigationRequest {
    route: string;
    error?: {
        title: string;
        message: string;
    };
}

export interface NameForm {
    name: FormControl<string>;
}

export interface AvatarStatus {
    readonly isAvailable: boolean;
    readonly owner: CompleteLobbyParticipant | null;
}

export type AvatarStatusMap = Record<Avatar, AvatarStatus>;
