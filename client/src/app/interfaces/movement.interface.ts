import { TileType } from '@common/enums/tile.enum';
import { GridCoordinate, TerrainTile, WorldObject } from './game.interface';
import { SessionParticipant } from './player.interface';

export interface TerrainContext {
    terrain: TerrainTile[][];
    objects: WorldObject[];
    objectMap?: Map<string, WorldObject>;
}

export interface MovementOptions {
    maxPoints: number;
    avoidPlayers?: SessionParticipant[];
}

export interface BfsData {
    visitedPositions: Set<string>;
    costToReach: Map<string, number>;
    reachablePositions: GridCoordinate[];
    queue: [GridCoordinate, number][];
}

export interface BasePath {
    path: GridCoordinate[];
    cost: number;
}

export interface PathCost extends BasePath {}

export interface PathResult extends BasePath {}

export interface MovementCalculationParams {
    mapContext: WorldMapContext;
    startPosition: GridCoordinate;
    movementOptions: MovementOptions;
}

export interface PathFindParams {
    mapContext: WorldMapContext;
    start: GridCoordinate;
    end: GridCoordinate;
    avoidPlayers?: SessionParticipant[];
}

export interface WorldMapContext {
    terrain: TerrainTile[][];
    objects: WorldObject[];
}

export interface CandidatePositionParams {
    mapContext: WorldMapContext;
    start: GridCoordinate;
    maxPoints: number;
}

export interface MovementCalculatorPositionValidationParams {
    mapContext: WorldMapContext;
    candidates: GridCoordinate[];
    start: GridCoordinate;
    options: MovementOptions;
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

export interface QueueItem {
    pos: GridCoordinate;
    cost: number;
}

export interface PathfindingData {
    visitedPositions: Set<string>;
    costToReach: Map<string, number>;
    previousPosition: Map<string, GridCoordinate>;
    queue: QueueItem[];
}

export interface ShortestPathParams {
    terrain: TerrainTile[][];
    objects: WorldObject[];
    start: GridCoordinate;
    destination: GridCoordinate;
    otherPlayers?: SessionParticipant[];
}

export interface PathSearchParams {
    start: GridCoordinate;
    destination: GridCoordinate;
    terrainContext: TerrainContext;
    pathfindingData: PathfindingData;
    otherPlayers?: SessionParticipant[];
}

export interface NeighborExplorationParams {
    currentPos: GridCoordinate;
    currentCost: number;
    directions: GridCoordinate[];
    terrainContext: TerrainContext;
    pathfindingData: PathfindingData;
    otherPlayers?: SessionParticipant[];
}

export interface PathReconstructionParams {
    start: GridCoordinate;
    destination: GridCoordinate;
    previousPosition: Map<string, GridCoordinate>;
}
