import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { GameEndReason } from '@common/dtos/game-event.dto';
import { GameSize } from '@common/enums/game-size.enum';

/**
 * Template for loading game information from database
 */
export interface GameTemplate {
    readonly size: GameSize;
    readonly tiles: TerrainTile[][];
    readonly items: WorldObject[];
}

/**
 * @interface GameEndContext
 * @description Context for game end events
 */
export interface GameEndContext {
    readonly channelId: string;
    readonly winnerId: string;
    readonly reason: GameEndReason;
}

/**
 * @interface GameEndedEvent
 * @description Event emitted when a game has ended
 */
export interface GameEndedEvent {
    readonly channelId: string;
}

/**
 * @interface GameSessionParticipant
 * @description Represents a participant in a game session
 */
export interface GameSessionParticipant {
    readonly id: string;
    readonly hasAbandoned: boolean;
}

/**
 * @interface GameSession
 * @description Represents an active game session
 */
export interface GameSession {
    readonly participants: GameSessionParticipant[];
}

/**
 * @interface SocketCleanupResult
 * @description Result of socket cleanup operation
 */
export interface SocketCleanupResult {
    readonly success: boolean;
    readonly error?: Error;
}

/**
 * @interface PlayerChangeContext
 * @description Context for player change events
 */
export interface PlayerChangeContext {
    readonly channelId: string;
    readonly playerId: string;
}

/**
 * @interface TurnTransitionResult
 * @description Result of a player turn transition operation
 */
export interface TurnTransitionResult {
    readonly success: boolean;
    readonly possibleMoves: GridCoordinateDto[];
}

/**
 * @interface CurrentPlayerChangedPayload
 * @description Event payload for current player changed
 */
export interface CurrentPlayerChangedPayload {
    readonly channelId: string;
    readonly playerId: string;
    readonly possiblePositions: GridCoordinateDto[];
}

/**
 * @interface NextPlayerChangedPayload
 * @description Event payload for next player changed
 */
export interface NextPlayerChangedPayload {
    readonly channelId: string;
    readonly playerId: string;
}
