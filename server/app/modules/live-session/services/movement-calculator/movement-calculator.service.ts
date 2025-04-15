import { WorldMapContext } from '@app/modules/live-session/interfaces/game-structure.interfaces';
import {
    BfsData,
    CandidatePositionParams,
    MovementCalculationParams,
    MovementPositionValidationParams,
    PathFindParams,
} from '@app/modules/live-session/interfaces/movement.interface';
import { PathCost } from '@app/modules/live-session/interfaces/path-coordination.interfaces';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile } from '@app/modules/live-session/models/world-map.model';
import { GridPositionService } from '@app/modules/live-session/services/grid-position/grid-position.service';
import { PathFindingAlgorithmService } from '@app/modules/live-session/services/path-finding-algorithm/path-finding-algorithm.service';
import { Injectable } from '@nestjs/common';

interface ExplorationParams {
    mapContext: WorldMapContext;
    position: GridCoordinate;
    currentCost: number;
    maxPoints: number;
    bfs: BfsData;
    activePlayer?: SessionParticipant;
}

@Injectable()
export class MovementCalculatorService {
    constructor(
        private readonly pathFinder: PathFindingAlgorithmService,
        private readonly gridPosition: GridPositionService,
    ) {}

    calculatePossibleMoves(params: MovementCalculationParams): GridCoordinate[] {
        const { mapContext, startPosition, movementOptions, activePlayer } = params;
        const { maxPoints } = movementOptions;

        if (maxPoints <= 0) {
            return [];
        }

        const candidateParams: CandidatePositionParams = {
            mapContext,
            start: startPosition,
            maxPoints,
        };
        const candidatePositions = this.findCandidatePositions(candidateParams, activePlayer);

        const validationParams: MovementPositionValidationParams = {
            mapContext,
            candidates: candidatePositions,
            start: startPosition,
            options: movementOptions,
        };
        return this.validatePositions(validationParams, activePlayer);
    }

    findPath(params: PathFindParams): PathCost {
        const { mapContext, start, end, avoidPlayers, activePlayer } = params;
        const { terrain, objects } = mapContext;

        const path = this.pathFinder.findShortestPath({
            terrain,
            objects,
            start,
            destination: end,
            otherPlayers: avoidPlayers,
        });

        if (path.path.length === 0) {
            return { path: [], cost: Infinity };
        }

        let cost = 0;
        for (let i = 1; i < path.path.length; i++) {
            const tile = this.gridPosition.getTileAt(path.path[i], terrain);
            cost += this.gridPosition.getTileCost(tile, activePlayer);
        }

        return { path: path.path, cost };
    }

    private validatePositions(params: MovementPositionValidationParams, activePlayer?: SessionParticipant): GridCoordinate[] {
        const { mapContext, candidates, start, options } = params;
        const { maxPoints, avoidPlayers } = options;
        const valid: GridCoordinate[] = [];

        for (const position of candidates) {
            if (position.row === start.row && position.col === start.col) {
                continue;
            }

            if (avoidPlayers && this.gridPosition.isPositionOccupied(position, avoidPlayers)) {
                continue;
            }

            const pathParams: PathFindParams = {
                mapContext,
                start,
                end: position,
                avoidPlayers,
                activePlayer,
            };
            const pathCost = this.findPath(pathParams);

            if (pathCost.cost <= maxPoints) {
                valid.push(position);
            }
        }

        return valid;
    }

    private findCandidatePositions(params: CandidatePositionParams, activePlayer?: SessionParticipant): GridCoordinate[] {
        const { mapContext, start, maxPoints } = params;
        const bfs = this.initializeBfs(start);
        return this.performBfs(mapContext, bfs, maxPoints, activePlayer);
    }

    private initializeBfs(start: GridCoordinate): BfsData {
        const bfsData: BfsData = {
            visitedPositions: new Set<string>(),
            costToReach: new Map<string, number>(),
            reachablePositions: [],
            queue: [[start, 0]],
        };

        const key = this.gridPosition.getPositionKey(start);
        bfsData.visitedPositions.add(key);
        bfsData.costToReach.set(key, 0);
        bfsData.reachablePositions.push(start);

        return bfsData;
    }

    private performBfs(mapContext: WorldMapContext, bfs: BfsData, maxPoints: number, activePlayer?: SessionParticipant): GridCoordinate[] {
        while (bfs.queue.length > 0) {
            const [position, cost] = bfs.queue.shift();
            const params: ExplorationParams = {
                mapContext,
                position,
                currentCost: cost,
                maxPoints,
                bfs,
                activePlayer,
            };
            this.exploreAdjacentPositions(params);
        }

        return bfs.reachablePositions;
    }

    private exploreAdjacentPositions(params: ExplorationParams): void {
        const { mapContext, position, currentCost, maxPoints, bfs, activePlayer } = params;
        const { terrain } = mapContext;
        const directions = this.gridPosition.getDirections();

        for (const direction of directions) {
            const nextPos: GridCoordinate = {
                row: position.row + direction.row,
                col: position.col + direction.col,
            };

            if (this.isPositionInvalid(nextPos, terrain, activePlayer)) {
                continue;
            }

            const tileCost = this.getTileCostForPosition(nextPos, terrain, activePlayer);
            if (tileCost < 0) {
                continue;
            }

            const totalCost = currentCost + tileCost;
            if (totalCost > maxPoints) {
                continue;
            }

            this.processBfsPosition(nextPos, totalCost, maxPoints, bfs);
        }
    }

    private isPositionInvalid(position: GridCoordinate, terrain: TerrainTile[][], activePlayer?: SessionParticipant): boolean {
        return this.gridPosition.isOutOfBounds(position, terrain) || this.gridPosition.isPositionBlocked(position, terrain);
    }

    private isPositionBlocked(position: GridCoordinate, terrain: TerrainTile[][], activePlayer?: SessionParticipant): boolean {
        if (this.gridPosition.isOutOfBounds(position, terrain)) {
            return true;
        }

        const tile = terrain[position.row][position.col];
        const tileCost = this.gridPosition.getTileCost(tile, activePlayer);

        return tileCost < 0;
    }

    private getTileCostForPosition(position: GridCoordinate, terrain: TerrainTile[][], activePlayer?: SessionParticipant): number {
        const tile = terrain[position.row][position.col];
        return this.gridPosition.getTileCost(tile, activePlayer);
    }

    private processBfsPosition(position: GridCoordinate, cost: number, maxPoints: number, bfs: BfsData): void {
        const key = this.gridPosition.getPositionKey(position);

        const existingCost = bfs.costToReach.get(key);
        if (existingCost !== undefined && existingCost <= cost) {
            return;
        }

        bfs.visitedPositions.add(key);
        bfs.costToReach.set(key, cost);
        bfs.reachablePositions.push(position);

        if (cost < maxPoints) {
            bfs.queue.push([position, cost]);
        }
    }
}
