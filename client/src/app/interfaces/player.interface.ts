import { FormControl } from '@angular/forms';
import { CompleteLobbyParticipant } from '@app/models/participants';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Position } from './game.interface';

export interface Player {
    id: string;
    name: string;
    avatar: Avatar;
    spawnPoint: Position;
    attributeModifier: Attribute;
    attributes: Record<Attribute, number>;
    maxAttributes: Record<Attribute, number>;
    combatsWon: number;
    hasAbandoned: boolean;
    position: Position;
    actionsPerRound: number;
}

export interface SimplePlayer {
    readonly id: string;
    readonly name: string;
    position: Position;
    readonly avatar: Avatar;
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
