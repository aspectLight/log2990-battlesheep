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
    player?: SessionParticipant;
}

export interface PathSearchParams extends CoordinatePair, TerrainContextData, PathfindingDataContainer, PlayerAvoidance {
    player?: SessionParticipant;
}

export interface NeighborExplorationParams extends PositionData, CostCalculation, TerrainContextData, PathfindingDataContainer, PlayerAvoidance {
    directions: GridCoordinate[];
    player?: SessionParticipant;
}

export interface PathReconstructionParams extends CoordinatePair {
    previousPosition: Map<string, GridCoordinate>;
}

export interface BfsData extends PositionTracker {
    reachablePositions: GridCoordinate[];
    queue: [GridCoordinate, number][];
}

export interface MovementCalculationParams extends WorldMapData {
    startPosition: GridCoordinate;
    movementOptions: MovementOptions;
    player?: SessionParticipant;
}

export interface PathFindParams extends WorldMapData {
    start: GridCoordinate;
    end: GridCoordinate;
    avoidPlayers?: SessionParticipant[];
    player?: SessionParticipant;
}

export interface MovementPositionValidationParams extends WorldMapData {
    candidates: GridCoordinate[];
    start: GridCoordinate;
    options: MovementOptions;
    player?: SessionParticipant;
}

export interface CandidatePositionParams extends WorldMapData {
    start: GridCoordinate;
    maxPoints: number;
    player?: SessionParticipant;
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
    player?: SessionParticipant;
}

export interface NeighborCostUpdateParams {
    costParams: CostCalculationParams;
    pathfindingData: PathfindingData;
    costToReach: Map<string, number>;
    previousPosition: Map<string, GridCoordinate>;
}

export interface ExploreAdjacentPositionsParams {
    mapContext: WorldMapContext;
    position: GridCoordinate;
    currentCost: number;
    maxPoints: number;
    bfs: BfsData;
    player?: SessionParticipant;
}
