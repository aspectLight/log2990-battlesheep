import { FormControl } from '@angular/forms';
import { CompleteLobbyParticipant } from '@app/models/participants';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Position } from './game.interface';

/**
 * Interface for player data
 */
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

/**
 * Interface for simplified player model
 */
export interface SimplePlayer {
    readonly id: string;
    readonly name: string;
    position: Position;
    readonly avatar: Avatar;
}

/**
 * Interface for character session builder
 */
export interface CharacterSessionBuilder {
    name: string;
    attributes: Record<Attribute, number>;
    avatar: Avatar | null;
    attributeModifier: Attribute | null;
}

/**
 * Interface for attribute mapping
 */
export interface AttributeMap {
    [Attribute.Health]: number;
    [Attribute.Speed]: number;
    [Attribute.Attack]: number;
    [Attribute.Defense]: number;
}

/**
 * Interface for navigation request
 */
export interface NavigationRequest {
    route: string;
    error?: {
        title: string;
        message: string;
    };
}

/**
 * Interface for name form
 */
export interface NameForm {
    name: FormControl<string>;
}

/**
 * Interface representing the availability status of an avatar in the lobby
 */
export interface AvatarStatus {
    readonly isAvailable: boolean;
    readonly owner: CompleteLobbyParticipant | null;
}

/**
 * Type representing availability status for all avatars
 */
export type AvatarStatusMap = Record<Avatar, AvatarStatus>;
