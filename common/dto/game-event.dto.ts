/**
 * This file contains all interfaces, enums, and type mappings related to game events.
 * We prefer keeping all event-related types in a single centralized file for easier
 * understanding and maintenance of our event system, rather than separating DTOs and
 * enums into different files. This approach makes it simpler to understand the entire
 * event flow without switching between multiple files.
 *
 * If this file becomes too large to maintain effectively, we may consider splitting
 * it into more focused modules.
 */

import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { GridCoordinateDto } from './board-event.dto';
import { TimerUpdateEventDto } from './time-event.dto';

export interface TerrainTileDto {
    readonly position: GridCoordinateDto;
    readonly type: TileType;
}

export interface SessionParticipantDto {
    readonly id: string;
    readonly name: string;
    readonly avatar: Avatar;
    readonly spawnPoint: GridCoordinateDto;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
    readonly maxAttributes: Record<Attribute, number>;
    readonly combatsWon: number;
    readonly hasAbandoned: boolean;
    readonly actionsPerRound: number;
}

export interface WorldObjectDto {
    readonly position: GridCoordinateDto;
    readonly type: ItemType;
}

export interface WorldMapDto {
    readonly size: GameSize;
    readonly terrain: TerrainTileDto[][];
    readonly objects: WorldObjectDto[];
}

export interface SessionConfigDto {
    readonly size: GameSize;
    readonly numberOfPlayers: number;
}

export interface SessionStateDto {
    readonly activePlayerId: string;
    readonly currentTurnPlayerId: string;
    readonly turnTimeRemaining: number;
    readonly activeParticipantCount: number;
    readonly possiblePositions: GridCoordinateDto[];
}

export interface LiveSessionDto {
    readonly channelId: string;
    readonly hostId: string;
    readonly config: SessionConfigDto;
    readonly state: SessionStateDto;
    readonly participants: SessionParticipantDto[];
    readonly worldMap: WorldMapDto;
}

export interface GameInitializationResponseDto {
    readonly success: boolean;
    readonly sessionId: string;
    readonly liveSession?: LiveSessionDto;
}

export interface ParticipantInitialStateDto {
    readonly id: string;
    readonly name: string;
    readonly avatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export interface GameInitializationRequestDto {
    readonly roomId: string;
    readonly gameTemplateId: string;
    readonly hostId: string;
    readonly participantsInitialState: ParticipantInitialStateDto[];
}

export interface ParticipantInitialStateDto {
    readonly id: string;
    readonly name: string;
    readonly avatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export interface GameInitializationRequestDto {
    readonly roomId: string;
    readonly gameTemplateId: string;
    readonly hostId: string;
    readonly participantsInitialState: ParticipantInitialStateDto[];
}

export enum TurnTransitionReason {
    Abandonment = 'ABANDONMENT',
    Forwarded = 'FORWARDED',
}

export enum GameEndReason {
    DefaultWin = 'DEFAULT_WIN',
    Completed = 'COMPLETED',
    CombatDomination = 'COMBAT_DOMINATION',
}

export enum AdminChangeReason {
    Disconnection = 'DISCONNECTION',
    Manual = 'MANUAL',
}

export interface CurrentPlayerChangedEventDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly possiblePositions: GridCoordinateDto[];
}

export interface NextPlayerChangedEventDto {
    readonly channelId: string;
    readonly playerId: string;
}

export interface AdminChangedEventDto {
    readonly channelId: string;
    readonly previousAdminId: string;
    readonly newAdminId: string;
    readonly reason: AdminChangeReason;
}

export interface GameEndedEventDto {
    readonly channelId: string;
    readonly winnerId: string;
    readonly reason: GameEndReason;
}

export enum GameSocketEvent {
    Initialize = 'game:action:initialize',
    TurnTransition = 'game:state:turnTransition',
    CurrentPlayerChanged = 'game:state:currentPlayerChanged',
    InitializeResponse = 'game:initialize:response',
    NextPlayerChanged = 'game:state:nextPlayerChanged',
    GameEnded = 'game:state:gameEnded',
}

export enum GameStateSocketEvent {
    TimerUpdated = 'game-state:timer:updated',
    ActivePlayerCountUpdated = 'game-state:active-player-count:updated',
    AdminIdUpdated = 'game-state:admin-id:updated',
    CurrentPlayerIdUpdated = 'game-state:current-player-id:updated',
    AdminRoleTransferred = 'game-state:admin:role-transferred',
}

export type GameSocketEventMap = {
    [GameSocketEvent.Initialize]: GameInitializationRequestDto;
    [GameSocketEvent.CurrentPlayerChanged]: CurrentPlayerChangedEventDto;
    [GameSocketEvent.InitializeResponse]: GameInitializationResponseDto;
    [GameSocketEvent.NextPlayerChanged]: NextPlayerChangedEventDto;
    [GameSocketEvent.GameEnded]: GameEndedEventDto;
};

export interface GameStateEventMap {
    [GameStateSocketEvent.TimerUpdated]: TimerUpdateEventDto;
    [GameStateSocketEvent.ActivePlayerCountUpdated]: CurrentPlayerChangedEventDto;
    [GameStateSocketEvent.AdminIdUpdated]: CurrentPlayerChangedEventDto;
    [GameStateSocketEvent.CurrentPlayerIdUpdated]: CurrentPlayerChangedEventDto;
    [GameStateSocketEvent.AdminRoleTransferred]: AdminChangedEventDto;
}
