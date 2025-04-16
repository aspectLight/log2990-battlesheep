import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { RoomFailureReason, StartGameFailureReason } from '@common/dtos/room-event.dto';
import { ParticipantData, WorldMapContext } from './game-structure.interfaces';

export interface BaseValidationResult {
    isValid: boolean;
}

export interface FailureReasonContainer<T> {
    reason?: T;
}

export interface RoomState {
    isLocked: boolean;
    isFull: boolean;
    completedPlayerCount: number;
}

export interface SessionContainer {
    session?: LiveSession;
}

export interface ParticipantContainer {
    player?: SessionParticipant;
}

export interface TerrainContext {
    terrain: TerrainTile[][];
    objects: WorldObject[];
    objectMap?: Map<string, WorldObject>;
}

export interface PositionContainer {
    position: GridCoordinate;
}

export interface DestinationContainer {
    destination: GridCoordinate;
}

export interface TerrainContextContainer {
    terrainContext: TerrainContext;
}

export interface PlayerContainer {
    otherPlayers?: SessionParticipant[];
}

export interface PlayerDataContainer {
    player?: SessionParticipant;
}

export interface RoomValidationResult extends BaseValidationResult, FailureReasonContainer<RoomFailureReason> {}

export interface RoomValidationDetails extends RoomValidationResult {
    roomState?: RoomState;
}

export interface GameStartValidationResult extends BaseValidationResult, FailureReasonContainer<StartGameFailureReason> {}

export interface RoomLockValidationResult extends RoomValidationResult {
    currentLockState: boolean;
}

export interface AvatarValidationResult extends BaseValidationResult, FailureReasonContainer<RoomFailureReason> {
    readonly isValid: boolean;
}

export interface SocketCleanupResult {
    success: boolean;
}

export interface PositionValidationParams extends PositionContainer, TerrainContextContainer, PlayerContainer, PlayerDataContainer {}

export interface PathValidationParams {
    path: GridCoordinate[];
    availablePoints: number;
    pathCost: number;
}

export interface DestinationValidationParams extends DestinationContainer {
    validDestinations: GridCoordinate[];
}

export interface TeleportValidationParams extends DestinationContainer, TerrainContextContainer, PlayerContainer, PlayerDataContainer {}

export interface MovementValidationResult extends BaseValidationResult, SessionContainer, ParticipantContainer {}

export interface ItemPositionSearchContext extends WorldMapContext, ParticipantData {}

export interface ItemPositionValidationParams {
    pos: GridCoordinate;
    context: ItemPositionSearchContext;
}
