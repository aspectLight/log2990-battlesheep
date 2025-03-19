import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { GridPositionService, WorldMapContext } from '@app/modules/live-session/services/grid-position.service';
import { PathFinderService } from '@app/modules/live-session/services/path-finder-facade.service';
import { Injectable, Logger } from '@nestjs/common';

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

@Injectable()
export class MovementCalculatorService {
    private readonly logger = new Logger(MovementCalculatorService.name);
    private readonly directions: GridCoordinate[] = [
        { row: -1, col: 0 }, // Up
        { row: 1, col: 0 }, // Down
        { row: 0, col: -1 }, // Left
        { row: 0, col: 1 }, // Right
    ];

    constructor(
        private readonly pathFinder: PathFinderService,
        private readonly gridPosition: GridPositionService,
    ) {}

    calculatePossibleMoves(
        terrain: TerrainTile[][],
        objects: WorldObject[],
        startPosition: GridCoordinate,
        movementOptions: MovementOptions,
    ): GridCoordinate[] {
        const { maxPoints } = movementOptions;

        if (maxPoints <= 0) {
            return [];
        }
        const mapContext: WorldMapContext = { terrain, objects };
        const candidatePositions = this.findCandidatePositions(mapContext, startPosition, maxPoints);

        return this.validatePositions(mapContext, candidatePositions, startPosition, movementOptions);
    }

    findPath(mapContext: WorldMapContext, start: GridCoordinate, end: GridCoordinate, avoidPlayers?: SessionParticipant[]): PathCost {
        const { terrain, objects } = mapContext;

        const path = this.pathFinder.findShortestPath({
            terrain,
            objects,
            start,
            destination: end,
            otherPlayers: avoidPlayers,
        });

        if (path.length === 0) {
            return { path: [], cost: Infinity };
        }

        let cost = 0;
        for (let i = 1; i < path.length; i++) {
            const tile = this.gridPosition.getTileAt(path[i], terrain);
            cost += this.gridPosition.getTileCost(tile);
        }

        return { path, cost };
    }

    private validatePositions(
        mapContext: WorldMapContext,
        candidates: GridCoordinate[],
        start: GridCoordinate,
        options: MovementOptions,
    ): GridCoordinate[] {
        const { maxPoints, avoidPlayers } = options;
        const valid: GridCoordinate[] = [];

        for (const position of candidates) {
            if (position.row === start.row && position.col === start.col) {
                continue;
            }

            if (avoidPlayers && this.gridPosition.isPositionOccupied(position, avoidPlayers)) {
                continue;
            }

            const pathCost = this.findPath(mapContext, start, position, avoidPlayers);

            if (pathCost.cost <= maxPoints) {
                valid.push(position);
            }
        }

        this.logger.log(`Found ${valid.length} valid moves out of ${candidates.length} candidates`);
        return valid;
    }

    private findCandidatePositions(mapContext: WorldMapContext, start: GridCoordinate, maxPoints: number): GridCoordinate[] {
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
        const { terrain, objects } = mapContext;
        const directions = this.directions;

        while (bfs.queue.length > 0) {
            const [position, cost] = bfs.queue.shift();

            for (const direction of directions) {
                const nextPos: GridCoordinate = {
                    row: position.row + direction.row,
                    col: position.col + direction.col,
                };

                if (this.gridPosition.isOutOfBounds(nextPos, terrain) || this.gridPosition.isPositionBlocked(nextPos, terrain, objects)) {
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
}
