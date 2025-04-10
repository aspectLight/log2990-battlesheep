import { TerrainContext } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile } from '@app/modules/live-session/models/world-map.model';
import { WorldMapContext } from './game-structure.interfaces';

export interface ValidityResult {
    valid: boolean;
}

export interface PathContainer {
    path: GridCoordinate[];
}

export interface OptionalPathContainer {
    path?: GridCoordinate[];
}

export interface CoordinatePair {
    start: GridCoordinate;
    destination: GridCoordinate;
}

export interface PositionBased {
    position?: GridCoordinate;
}

export interface PositionData {
    currentPos: GridCoordinate;
}

export interface NextPositionData {
    nextPos: GridCoordinate;
}

export interface CostData {
    cost: number;
}

export interface OptionalCostData {
    cost?: number;
}

export interface CostCalculation {
    currentCost: number;
}

export interface PositionCostPair {
    pos: GridCoordinate;
    cost: number;
}

export interface MovementPointsData {
    newMovementPoints?: number;
}

export interface PositionTracker {
    visitedPositions: Set<string>;
    costToReach: Map<string, number>;
}

export interface TerrainContextData {
    terrainContext: TerrainContext;
}

export interface TerrainData {
    terrain: TerrainTile[][];
}

export interface WorldMapData {
    mapContext: WorldMapContext;
}

export interface PlayerAvoidance {
    otherPlayers?: SessionParticipant[];
    avoidPlayers?: SessionParticipant[];
}

export interface PathfindingData extends PositionTracker {
    previousPosition: Map<string, GridCoordinate>;
    queue: QueueItem[];
}

export interface PathfindingDataContainer {
    pathfindingData: PathfindingData;
}

export interface QueueItem extends PositionCostPair {}

export interface PathResult extends PathContainer, CostData {}

export interface PathCost extends PathContainer, CostData {}

export interface PathCalculationResult extends ValidityResult {
    pathResult?: PathResult;
}

export interface MovementOptions {
    maxPoints: number;
    avoidPlayers?: SessionParticipant[];
}

export interface MovementPathValidationResult extends ValidityResult, OptionalPathContainer, OptionalCostData, MovementPointsData {}

export interface PathCostValidationResult extends ValidityResult, MovementPointsData {}
