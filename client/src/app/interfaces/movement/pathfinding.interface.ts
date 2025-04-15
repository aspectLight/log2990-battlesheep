import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldObject } from '@app/interfaces/game/game-state.interface';
import { TerrainContext, TerrainTile } from '@app/interfaces/game/terrain.interface';
import { SessionParticipant } from '@app/interfaces/player/player-state.interface';
import { TileType } from '@common/enums/tile.enum';

export interface BfsData {
    visitedPositions: Set<string>;
    costToReach: Map<string, number>;
    reachablePositions: GridCoordinate[];
    queue: [GridCoordinate, number][];
}

export interface ExploreAdjacentPositionsParams {
    position: GridCoordinate;
    cost: number;
    maxPoints: number;
    directions: GridCoordinate[];
    terrain: TerrainTile[][];
    bfs: BfsData;
}

export interface MovementOptions {
    maxPoints: number;
    avoidPlayers?: SessionParticipant[];
    activePlayer?: SessionParticipant;
}

export interface MovementCalculationParams {
    mapContext: WorldMapContext;
    startPosition: GridCoordinate;
    movementOptions: MovementOptions;
    activePlayer?: SessionParticipant;
}

export interface PathFindParams {
    mapContext: WorldMapContext;
    start: GridCoordinate;
    end: GridCoordinate;
    avoidPlayers?: SessionParticipant[];
    activePlayer?: SessionParticipant;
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
    activePlayer?: SessionParticipant;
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

export interface PositionProcessingParams {
    nextPos: GridCoordinate;
    currentPos: GridCoordinate;
    currentCost: number;
    nextKey: string;
    pathfindingData: PathfindingData;
    terrainContext: TerrainContext;
}
