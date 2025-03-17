import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { Injectable, Logger } from '@nestjs/common';
import { PathAnalyzerService, PositionValidationParams, TerrainContext } from './path-analyzer.service';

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

@Injectable()
export class PathFindingAlgorithmService {
    private readonly logger = new Logger(PathFindingAlgorithmService.name);

    constructor(private readonly pathAnalyzer: PathAnalyzerService) {}

    findShortestPath(params: ShortestPathParams): PathResult {
        const { terrain, objects, start, destination, otherPlayers } = params;

        if (this.pathAnalyzer.isSamePosition(start, destination)) {
            return { path: [start], cost: 0 };
        }

        if (otherPlayers && this.pathAnalyzer.isPositionOccupiedByPlayer(destination, otherPlayers)) {
            this.logger.debug(`Destination (${destination.row},${destination.col}) is occupied by another player`);
            return { path: [], cost: Infinity };
        }

        const objectMap = this.pathAnalyzer.createObjectMap(objects);
        const terrainContext: TerrainContext = {
            terrain,
            objects,
            objectMap,
        };

        const pathfindingData: PathfindingData = {
            visitedPositions: new Set<string>(),
            costToReach: new Map<string, number>(),
            previousPosition: new Map<string, GridCoordinate>(),
            queue: [{ pos: start, cost: 0 }],
        };

        const pathParams: PathSearchParams = {
            start,
            destination,
            terrainContext,
            pathfindingData,
            otherPlayers,
        };

        const found = this.runDijkstra(pathParams);

        if (!found) {
            return { path: [], cost: Infinity };
        }

        const reconstructionParams: PathReconstructionParams = {
            start,
            destination,
            previousPosition: pathfindingData.previousPosition,
        };

        const path = this.reconstructPath(reconstructionParams);
        const cost = this.calculatePathCost(path, terrain);

        return { path, cost };
    }

    private calculatePathCost(path: GridCoordinate[], terrain: TerrainTile[][]): number {
        let cost = 0;

        for (let i = 1; i < path.length; i++) {
            cost += this.pathAnalyzer.calculateMovementCost(path[i], terrain);
        }
        return cost;
    }

    private runDijkstra(params: PathSearchParams): boolean {
        const { start, destination, terrainContext, pathfindingData, otherPlayers } = params;
        const { visitedPositions, costToReach, queue } = pathfindingData;

        if (otherPlayers && otherPlayers.length > 0) {
            this.logger.debug(`Pathfinding with ${otherPlayers.length} other players as obstacles`);
        }

        const directions = [
            { row: -1, col: 0 },
            { row: 0, col: 1 },
            { row: 1, col: 0 },
            { row: 0, col: -1 },
        ];

        const startKey = this.pathAnalyzer.getPositionKey(start);
        costToReach.set(startKey, 0);

        while (queue.length > 0) {
            queue.sort((a, b) => a.cost - b.cost);

            const current = queue.shift();
            if (!current) continue;

            const currentPos = current.pos;
            const currentKey = this.pathAnalyzer.getPositionKey(currentPos);

            if (visitedPositions.has(currentKey) && currentKey !== startKey) {
                continue;
            }

            visitedPositions.add(currentKey);

            if (this.pathAnalyzer.isSamePosition(currentPos, destination)) {
                return true;
            }

            const currentCost = costToReach.get(currentKey) ?? 0;
            const neighborParams: NeighborExplorationParams = {
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
                otherPlayers,
            };

            this.exploreNeighbors(neighborParams);
        }

        this.logger.debug('No valid path found after exploring all possible positions');
        return false;
    }

    private exploreNeighbors(params: NeighborExplorationParams): void {
        const { currentPos, currentCost, directions, terrainContext, pathfindingData, otherPlayers } = params;
        const { costToReach, previousPosition, visitedPositions } = pathfindingData;
        const { terrain } = terrainContext;

        for (const dir of directions) {
            const nextPos: GridCoordinate = {
                row: currentPos.row + dir.row,
                col: currentPos.col + dir.col,
            };

            const nextKey = this.pathAnalyzer.getPositionKey(nextPos);

            if (visitedPositions.has(nextKey)) {
                continue;
            }

            const validationParams: PositionValidationParams = {
                position: nextPos,
                terrainContext,
                otherPlayers,
            };

            if (!this.pathAnalyzer.isValidPositionForPath(validationParams)) {
                continue;
            }

            const tile = terrain[nextPos.row][nextPos.col];
            const tileCost = this.pathAnalyzer.getTileCost(tile);
            const totalCost = currentCost + tileCost;

            const existingCost = costToReach.get(nextKey);
            if (existingCost === undefined || totalCost < existingCost) {
                costToReach.set(nextKey, totalCost);
                previousPosition.set(nextKey, currentPos);
                const queueItem = { pos: nextPos, cost: totalCost };
                this.addToQueue(queueItem, pathfindingData);
            }
        }
    }

    private addToQueue(item: QueueItem, pathfindingData: PathfindingData): void {
        pathfindingData.queue.push(item);
    }

    private reconstructPath(params: PathReconstructionParams): GridCoordinate[] {
        const { start, destination, previousPosition } = params;
        const path: GridCoordinate[] = [];
        let current = destination;
        path.unshift(current);

        while (!this.pathAnalyzer.isSamePosition(current, start)) {
            const currentKey = this.pathAnalyzer.getPositionKey(current);
            const prev = previousPosition.get(currentKey);
            if (!prev) {
                break;
            }
            path.unshift(prev);
            current = prev;
        }

        return path;
    }
}
