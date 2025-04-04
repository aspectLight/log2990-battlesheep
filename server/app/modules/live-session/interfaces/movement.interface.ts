import { TerrainContext } from '@app/modules/live-session/interfaces/validation-result.interface';
import { WorldMapContext } from '@app/modules/live-session/interfaces/world-map-context.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';

export interface MovementPathValidationResult {
    valid: boolean;
    path?: GridCoordinate[];
    cost?: number;
    newMovementPoints?: number;
}

export interface PathResult {
    path: GridCoordinate[];
    cost: number;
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

export interface PathCost {
    path: GridCoordinate[];
    cost: number;
}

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

export interface PositionValidationParams {
    mapContext: WorldMapContext;
    candidates: GridCoordinate[];
    start: GridCoordinate;
    options: MovementOptions;
}

export interface CandidatePositionParams {
    mapContext: WorldMapContext;
    start: GridCoordinate;
    maxPoints: number;
}

export interface MovementStepExecutionParams {
    channelId: string;
    playerId: string;
    currentIndex: number;
    currentSpeed: number;
    timerKey: string;
    nextPosition: GridCoordinate;
    path: GridCoordinate[];
    stepCosts: number[];
}

export interface PathStepCosts {
    path: GridCoordinate[];
    stepCosts: number[];
    totalCost: number;
}
