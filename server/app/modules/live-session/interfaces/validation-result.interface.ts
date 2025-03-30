import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { RoomFailureReason, StartGameFailureReason } from '@common/dtos/room-event.dto';
import { TileType } from '@common/enums/tile.enum';

export interface BaseValidationResult {
    isValid: boolean;
}

export interface RoomValidationResult extends BaseValidationResult {
    reason?: RoomFailureReason;
}

export interface RoomValidationDetails extends RoomValidationResult {
    roomState?: {
        isLocked: boolean;
        isFull: boolean;
        completedPlayerCount: number;
    };
}

export interface GameStartValidationResult extends BaseValidationResult {
    reason?: StartGameFailureReason;
}

export interface RoomLockValidationResult extends RoomValidationResult {
    currentLockState: boolean;
}

export interface AvatarValidationResult {
    readonly isValid: boolean;
    readonly reason?: RoomFailureReason;
}

export interface SocketCleanupResult {
    success: boolean;
    error?: Error;
}

export interface TerrainContext {
    terrain: TerrainTile[][];
    objects: WorldObject[];
    objectMap?: Map<string, WorldObject>;
}

export interface PositionValidationParams {
    position: GridCoordinate;
    terrainContext: TerrainContext;
    otherPlayers?: SessionParticipant[];
}

export interface DoorCheckParams {
    position: GridCoordinate;
    tileType: TileType;
    objects: WorldObject[];
}

export interface PathValidationParams {
    path: GridCoordinate[];
    availablePoints: number;
    pathCost: number;
}

export interface DestinationValidationParams {
    destination: GridCoordinate;
    validDestinations: GridCoordinate[];
}

export interface TeleportValidationParams {
    destination: GridCoordinate;
    terrainContext: TerrainContext;
    otherPlayers?: SessionParticipant[];
}
