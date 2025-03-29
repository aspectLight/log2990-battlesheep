import { Injectable } from '@angular/core';
import { GridCoordinate } from '@app/models/coordinates.model';
import { SessionParticipant } from '@app/models/participant.model';
import { TerrainTile, WorldObject } from '@app/models/world-map.model';
import { PathAnalyzerService } from './path-analyzer.service';
import { PathFindingAlgorithmService } from './path-finding-algorithm.service';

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

export interface WorldMapContext {
    terrain: TerrainTile[][];
    objects: WorldObject[];
}

@Injectable({
    providedIn: 'root',
})
export class MovementCalculatorService {
    constructor(
        private readonly pathFinder: PathFindingAlgorithmService,
        private readonly gridPosition: PathAnalyzerService,
    ) {}

    calculatePossibleMoves(params: MovementCalculationParams): GridCoordinate[] {
        const { mapContext, startPosition, movementOptions } = params;
        const { maxPoints } = movementOptions;

        if (maxPoints <= 0) {
            return [];
        }

        const candidateParams: CandidatePositionParams = {
            mapContext,
            start: startPosition,
            maxPoints,
        };
        const candidatePositions = this.findCandidatePositions(candidateParams);

        const validationParams: PositionValidationParams = {
            mapContext,
            candidates: candidatePositions,
            start: startPosition,
            options: movementOptions,
        };
        return this.validatePositions(validationParams);
    }

    findPath(params: PathFindParams): PathCost {
        const { mapContext, start, end, avoidPlayers } = params;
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
            const tile = terrain[path.path[i].row][path.path[i].col];
            cost += this.gridPosition.getTileCost(tile);
        }

        return { path: path.path, cost };
    }

    private validatePositions(params: PositionValidationParams): GridCoordinate[] {
        const { mapContext, candidates, start, options } = params;
        const { maxPoints, avoidPlayers } = options;
        const valid: GridCoordinate[] = [];

        for (const position of candidates) {
            if (position.row === start.row && position.col === start.col) {
                continue;
            }

            if (avoidPlayers && this.isPositionOccupied(position, avoidPlayers)) {
                continue;
            }

            const pathParams: PathFindParams = {
                mapContext,
                start,
                end: position,
                avoidPlayers,
            };
            const pathCost = this.findPath(pathParams);

            if (pathCost.cost <= maxPoints) {
                valid.push(position);
            }
        }

        return valid;
    }

    private findCandidatePositions(params: CandidatePositionParams): GridCoordinate[] {
        const { mapContext, start, maxPoints } = params;
        const bfs = this.initializeBfs(start);
        return this.performBfs(mapContext, bfs, maxPoints);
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

    private performBfs(mapContext: WorldMapContext, bfs: BfsData, maxPoints: number): GridCoordinate[] {
        const { terrain } = mapContext;
        const directions = this.getDirections();

        while (bfs.queue.length > 0) {
            const [position, cost] = bfs.queue.shift() as [GridCoordinate, number];

            for (const direction of directions) {
                const nextPos: GridCoordinate = {
                    row: position.row + direction.row,
                    col: position.col + direction.col,
                };

                if (this.gridPosition.isOutOfBounds(nextPos, terrain) || this.isPositionBlocked(nextPos, terrain)) {
                    continue;
                }

                const tile = terrain[nextPos.row][nextPos.col];
                const tileCost = this.gridPosition.getTileCost(tile);

                if (tileCost < 0) {
                    continue;
                }

                const totalCost = cost + tileCost;
                if (totalCost > maxPoints) {
                    continue;
                }

                this.processBfsPosition(nextPos, totalCost, maxPoints, bfs);
            }
        }

        return bfs.reachablePositions;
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

    private getDirections(): GridCoordinate[] {
        return [
            { row: -1, col: 0 },
            { row: 0, col: 1 },
            { row: 1, col: 0 },
            { row: 0, col: -1 },
        ];
    }

    private isPositionOccupied(position: GridCoordinate, players: SessionParticipant[]): boolean {
        return this.gridPosition.isPositionOccupiedByPlayer(position, players);
    }

    private isPositionBlocked(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        if (this.gridPosition.isOutOfBounds(position, terrain)) {
            return true;
        }

        const tile = terrain[position.row][position.col];
        const tileCost = this.gridPosition.getTileCost(tile);

        return tileCost < 0;
    }
}
