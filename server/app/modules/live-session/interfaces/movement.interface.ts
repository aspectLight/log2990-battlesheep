import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { WorldObject } from '@app/modules/live-session/models/world-map.model';
import { WorldMapContext } from './game-structure.interfaces';
import {
    CoordinatePair,
    CostCalculation,
    MovementOptions,
    NextPositionData,
    PathContainer,
    PathfindingData,
    PathfindingDataContainer,
    PlayerAvoidance,
    PositionData,
    PositionTracker,
    TerrainContextData,
    TerrainData,
    WorldMapData,
} from './path-coordination.interfaces';

export interface ShortestPathParams extends CoordinatePair, PlayerAvoidance, TerrainData {
    objects: WorldObject[];
}

export interface PathSearchParams extends CoordinatePair, TerrainContextData, PathfindingDataContainer, PlayerAvoidance {}

export interface NeighborExplorationParams extends PositionData, CostCalculation, TerrainContextData, PathfindingDataContainer, PlayerAvoidance {
    directions: GridCoordinate[];
}

export interface PathReconstructionParams extends CoordinatePair {
    previousPosition: Map<string, GridCoordinate>;
}

export interface BfsData extends PositionTracker {
    reachablePositions: GridCoordinate[];
    queue: [GridCoordinate, number][];
}

export interface MovementCalculationParams extends WorldMapData {
    mapContext: WorldMapContext;
    startPosition: GridCoordinate;
    movementOptions: MovementOptions;
    activePlayer?: SessionParticipant;
}

export interface PathFindParams extends WorldMapData {
    mapContext: WorldMapContext;
    start: GridCoordinate;
    end: GridCoordinate;
    avoidPlayers?: SessionParticipant[];
    activePlayer?: SessionParticipant;
}

export interface MovementPositionValidationParams extends WorldMapData {
    candidates: GridCoordinate[];
    start: GridCoordinate;
    options: MovementOptions;
}

export interface CandidatePositionParams extends WorldMapData {
    start: GridCoordinate;
    maxPoints: number;
}

export interface MovementStepExecutionParams extends PathContainer {
    channelId: string;
    playerId: string;
    currentIndex: number;
    currentSpeed: number;
    timerKey: string;
    nextPosition: GridCoordinate;
    stepCosts: number[];
}

export interface PathStepCosts {
    path: GridCoordinate[];
    stepCosts: number[];
    totalCost: number;
    cost?: number;
}

export type PathValidityCheckParams = ShortestPathParams;

export type TerrainContextInitParams = WorldMapContext;

export interface DijkstraInitParams extends TerrainContextData {
    start: GridCoordinate;
}

export interface NeighborValidationParams extends NextPositionData, TerrainContextData, PlayerAvoidance, CostCalculation, PositionData {
    costToReach: Map<string, number>;
    previousPosition: Map<string, GridCoordinate>;
}

export interface CostCalculationParams extends NextPositionData, TerrainData, CostCalculation, PositionData {}

export interface PathFinalizationParams extends CoordinatePair, PathfindingDataContainer, TerrainData {
    found: boolean;
}

export interface NeighborCostUpdateParams {
    costParams: CostCalculationParams;
    pathfindingData: PathfindingData;
    costToReach: Map<string, number>;
    previousPosition: Map<string, GridCoordinate>;
}
