import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

/**
 * Grid coordinate data transfer object
 */
export interface GridCoordinateDto {
    readonly row: number;
    readonly col: number;
}

/**
 * Terrain tile data transfer object
 */
export interface TerrainTileDto {
    readonly position: GridCoordinateDto;
    readonly type: TileType;
}

/**
 * Session participant data transfer object
 */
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
}

/**
 * World object data transfer object
 */
export interface WorldObjectDto {
    readonly position: GridCoordinateDto;
    readonly type: ItemType;
}

/**
 * World map data transfer object
 */
export interface WorldMapDto {
    readonly size: GameSize;
    readonly terrain: TerrainTileDto[][];
    readonly objects: WorldObjectDto[];
}

/**
 * Session configuration data transfer object
 */
export interface SessionConfigDto {
    readonly size: GameSize;
    readonly numberOfPlayers: number;
}

/**
 * Session state data transfer object
 */
export interface SessionStateDto {
    readonly activePlayerId: string;
    readonly currentTurnPlayerId: string;
    readonly turnTimeRemaining: number;
    readonly activeParticipantCount: number;
}

/**
 * Live session data transfer object
 */
export interface LiveSessionDto {
    readonly channelId: string;
    readonly hostId: string;
    readonly config: SessionConfigDto;
    readonly state: SessionStateDto;
    readonly participants: SessionParticipantDto[];
    readonly worldMap: WorldMapDto;
}

/**
 * Game initialization response payload
 *
 * Contains the result of a game initialization request.
 * Includes session information if the initialization was successful.
 */
export interface GameInitializationResponseDto {
    /**
     * Indicates whether the game initialization was successful
     */
    readonly success: boolean;

    /**
     * Unique identifier for the created game session
     */
    readonly sessionId: string;

    /**
     * Complete live session data if initialization was successful
     * Will be undefined if initialization failed
     */
    readonly liveSession?: LiveSessionDto;
}
