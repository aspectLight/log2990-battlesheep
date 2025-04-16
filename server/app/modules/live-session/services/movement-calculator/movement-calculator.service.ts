import { WorldMapContext } from '@app/modules/live-session/interfaces/game-structure.interfaces';
import {
    BfsData,
    CandidatePositionParams,
    ExploreAdjacentPositionsParams,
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
@Injectable()
export class MovementCalculatorService {
    constructor(
        private readonly pathFinder: PathFindingAlgorithmService,
        private readonly gridPosition: GridPositionService,
    ) {}

    calculatePossibleMoves(params: MovementCalculationParams): GridCoordinate[] {
        const { mapContext, startPosition, movementOptions, player } = params;
        const { maxPoints } = movementOptions;

        if (maxPoints <= 0) {
            return [];
        }

        const candidateParams: CandidatePositionParams = {
            mapContext,
            start: startPosition,
            maxPoints,
            player,
        };
        const candidatePositions = this.findCandidatePositions(candidateParams);

        const validationParams: MovementPositionValidationParams = {
            mapContext,
            candidates: candidatePositions,
            start: startPosition,
            options: movementOptions,
            player,
        };
        return this.validatePositions(validationParams);
    }

    findPath(params: PathFindParams): PathCost {
        const { mapContext, start, end, avoidPlayers, player } = params;
        const { terrain, objects } = mapContext;

        const path = this.pathFinder.findShortestPath({
            terrain,
            objects,
            start,
            destination: end,
            otherPlayers: avoidPlayers,
            player,
        });

        if (path.path.length === 0) {
            return { path: [], cost: Infinity };
        }

        let cost = 0;
        for (let i = 1; i < path.path.length; i++) {
            const tile = this.gridPosition.getTileAt(path.path[i], terrain);
            cost += this.gridPosition.getTileCost(tile, player);
        }

        return { path: path.path, cost };
    }

    private validatePositions(params: MovementPositionValidationParams): GridCoordinate[] {
        const { mapContext, candidates, start, options, player } = params;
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
                player,
            };
            const pathCost = this.findPath(pathParams);

            if (pathCost.cost <= maxPoints) {
                valid.push(position);
            }
        }

        return valid;
    }

    private findCandidatePositions(params: CandidatePositionParams): GridCoordinate[] {
        const { mapContext, start, maxPoints, player } = params;
        const bfs = this.initializeBfs(start);
        return this.performBfs(mapContext, bfs, maxPoints, player);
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

    private performBfs(mapContext: WorldMapContext, bfs: BfsData, maxPoints: number, player?: SessionParticipant): GridCoordinate[] {
        while (bfs.queue.length > 0) {
            const [position, cost] = bfs.queue.shift();

            const params: ExploreAdjacentPositionsParams = {
                mapContext,
                position,
                currentCost: cost,
                maxPoints,
                bfs,
                player,
            };

            this.exploreAdjacentPositions(params);
        }

        return bfs.reachablePositions;
    }

    private exploreAdjacentPositions(params: ExploreAdjacentPositionsParams): void {
        const { mapContext, position, currentCost, maxPoints, bfs, player } = params;
        const { terrain } = mapContext;
        const directions = this.gridPosition.getDirections();

        for (const direction of directions) {
            const nextPos: GridCoordinate = {
                row: position.row + direction.row,
                col: position.col + direction.col,
            };

            if (this.isPositionInvalid(nextPos, terrain, player)) {
                continue;
            }

            const tileCost = this.getTileCostForPosition(nextPos, terrain, player);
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

    private isPositionInvalid(position: GridCoordinate, terrain: TerrainTile[][], player?: SessionParticipant): boolean {
        // we don't want to use nullish coalescing here because we want to return true if the player is undefined
        // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
        return this.gridPosition.isOutOfBounds(position, terrain) || this.gridPosition.isPositionBlocked(position, terrain, player);
    }

    private getTileCostForPosition(position: GridCoordinate, terrain: TerrainTile[][], player?: SessionParticipant): number {
        const tile = terrain[position.row][position.col];
        return this.gridPosition.getTileCost(tile, player);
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
