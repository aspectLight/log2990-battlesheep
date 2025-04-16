import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { ParticipantData, WorldMapContext } from './game-structure.interfaces';
import {
    CoordinatePair,
    CostData,
    MovementOptions,
    PathContainer,
    PathfindingData,
    PathfindingDataContainer,
    PlayerAvoidance,
    PositionBased,
    PositionTracker,
    TerrainContextData,
    WorldMapData,
} from './path-coordination.interfaces';

export interface InventoryDropContext extends WorldMapContext, ParticipantData {
    startPosition: GridCoordinate;
    playerId: string;
}

export interface AvailableAction {
    type: GameplayActionType;
    targetPosition: GridCoordinate;
}

export interface SwapInventoryItemParams extends PositionBased {
    channelId: string;
    player: SessionParticipant;
    itemToPickup: WorldObject;
    itemToDiscard: ItemType;
    position: GridCoordinate;
}

export interface ShortestPathParams extends CoordinatePair, PlayerAvoidance {
    terrain: TerrainTile[][];
    objects: WorldObject[];
}

export interface PathSearchParams extends CoordinatePair, TerrainContextData, PathfindingDataContainer, PlayerAvoidance {}

export interface NeighborExplorationParams extends TerrainContextData, PathfindingDataContainer, PlayerAvoidance {
    currentPos: GridCoordinate;
    currentCost: number;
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
    startPosition: GridCoordinate;
    movementOptions: MovementOptions;
    player?: SessionParticipant;
}

export interface PathFindParams extends WorldMapData, PlayerAvoidance {
    start: GridCoordinate;
    end: GridCoordinate;
    player?: SessionParticipant;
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

export interface PathStepCosts extends PathContainer, CostData {
    stepCosts: number[];
    totalCost: number;
}

export type PathValidityCheckParams = ShortestPathParams;
export type TerrainContextInitParams = WorldMapContext;

export interface DijkstraInitParams extends TerrainContextData {
    start: GridCoordinate;
}

export interface NeighborValidationParams extends TerrainContextData, PlayerAvoidance {
    nextPos: GridCoordinate;
    currentCost: number;
    costToReach: Map<string, number>;
    previousPosition: Map<string, GridCoordinate>;
    currentPos: GridCoordinate;
}

export interface CostCalculationParams {
    nextPos: GridCoordinate;
    terrain: TerrainTile[][];
    currentCost: number;
    currentPos: GridCoordinate;
}

export interface PathFinalizationParams extends CoordinatePair, PathfindingDataContainer {
    found: boolean;
    terrain: TerrainTile[][];
}

export interface NeighborCostUpdateParams {
    costParams: CostCalculationParams;
    pathfindingData: PathfindingData;
    costToReach: Map<string, number>;
    previousPosition: Map<string, GridCoordinate>;
}

export interface AttributeEffect {
    attribute: Attribute;
    value: number;
}

export interface TerrainEffect {
    itemType: ItemType;
    tileType: TileType;
    attribute: Attribute;
    value: number;
    playerEffectSet: Set<string>;
    effectKey: string;
}

export type ItemEffectsMap = Partial<Record<ItemType, AttributeEffect[]>>;
export type TerrainEffectsMap = Partial<Record<ItemType, TerrainEffect>>;
