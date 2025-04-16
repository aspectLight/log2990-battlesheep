import { CARDINAL_DIRECTIONS } from '@app/modules/live-session/constants/grid.constants';
import {
    DijkstraInitParams,
    NeighborExplorationParams,
    PathFinalizationParams,
    PathReconstructionParams,
    PathSearchParams,
    PathValidityCheckParams,
    ShortestPathParams,
    TerrainContextInitParams,
} from '@app/modules/live-session/interfaces/movement.interface';
import { PathResult, PathfindingData, QueueItem } from '@app/modules/live-session/interfaces/path-coordination.interfaces';
import { PositionValidationParams, TerrainContext } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile } from '@app/modules/live-session/models/world-map.model';
import { PathAnalyzerService } from '@app/modules/live-session/services/path-analyzer/path-analyzer.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PathFindingAlgorithmService {
    constructor(private readonly pathAnalyzer: PathAnalyzerService) {}

    findShortestPath(params: ShortestPathParams): PathResult {
        const { terrain, objects, start, destination, otherPlayers, player } = params;

        if (this.pathAnalyzer.isSamePosition(start, destination)) {
            return { path: [start], cost: 0 };
        }

        if (!this.isPathValid({ start, destination, terrain, objects, otherPlayers, player })) {
            return { path: [], cost: Infinity };
        }

        const terrainContext = this.initializeTerrainContext({ terrain, objects });
        const pathfindingData = this.initializePathfindingData({ start, terrainContext });

        const pathParams: PathSearchParams = {
            start,
            destination,
            terrainContext,
            pathfindingData,
            otherPlayers,
            player,
        };

        const found = this.runDijkstra(pathParams);
        return this.finalizePathResult({
            found,
            start,
            destination,
            pathfindingData,
            terrain,
            player,
        });
    }

    private isPathValid(params: PathValidityCheckParams): boolean {
        const { start, destination, otherPlayers } = params;

        if (this.pathAnalyzer.isSamePosition(start, destination)) {
            return true;
        }

        if (otherPlayers && this.pathAnalyzer.isPositionOccupiedByPlayer(destination, otherPlayers)) {
            return false;
        }

        return true;
    }

    private initializeTerrainContext(params: TerrainContextInitParams): TerrainContext {
        const { terrain, objects } = params;
        const objectMap = this.pathAnalyzer.createObjectMap(objects);

        return {
            terrain,
            objects,
            objectMap,
        };
    }

    private initializePathfindingData(params: DijkstraInitParams): PathfindingData {
        const { start } = params;
        const pathfindingData: PathfindingData = {
            visitedPositions: new Set<string>(),
            costToReach: new Map<string, number>(),
            previousPosition: new Map<string, GridCoordinate>(),
            queue: [{ pos: start, cost: 0 }],
        };

        const startKey = this.pathAnalyzer.getPositionKey(start);
        pathfindingData.costToReach.set(startKey, 0);

        return pathfindingData;
    }

    private finalizePathResult(params: PathFinalizationParams): PathResult {
        const { found, start, destination, pathfindingData, terrain, player } = params;

        if (!found) {
            return { path: [], cost: Infinity };
        }

        const reconstructionParams: PathReconstructionParams = {
            start,
            destination,
            previousPosition: pathfindingData.previousPosition,
        };

        const path = this.reconstructPath(reconstructionParams);
        const cost = this.calculatePathCost(path, terrain, player);

        return { path, cost };
    }

    private calculatePathCost(path: GridCoordinate[], terrain: TerrainTile[][], player?: SessionParticipant): number {
        let cost = 0;

        for (let i = 1; i < path.length; i++) {
            cost += this.pathAnalyzer.calculateMovementCost(path[i], terrain, player);
        }
        return cost;
    }

    private runDijkstra(params: PathSearchParams): boolean {
        const { start, destination, terrainContext, pathfindingData, otherPlayers, player } = params;
        const { visitedPositions, queue } = pathfindingData;

        const directions = this.getDirections();
        const startKey = this.pathAnalyzer.getPositionKey(start);

        while (queue.length > 0) {
            queue.sort((a, b) => a.cost - b.cost);
            const current = queue.shift();
            if (!current) continue;

            const currentPos = current.pos;
            const currentKey = this.pathAnalyzer.getPositionKey(currentPos);

            if (this.shouldSkipPosition(currentKey, startKey, visitedPositions)) {
                continue;
            }

            visitedPositions.add(currentKey);

            if (this.pathAnalyzer.isSamePosition(currentPos, destination)) {
                return true;
            }

            const currentCost = pathfindingData.costToReach.get(currentKey) ?? 0;
            this.exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
                otherPlayers,
                player,
            });
        }

        return false;
    }

    private shouldSkipPosition(currentKey: string, startKey: string, visitedPositions: Set<string>): boolean {
        return visitedPositions.has(currentKey) && currentKey !== startKey;
    }

    private getDirections(): GridCoordinate[] {
        return CARDINAL_DIRECTIONS;
    }

    private exploreNeighbors(params: NeighborExplorationParams): void {
        const { currentPos, currentCost, directions, terrainContext, pathfindingData, otherPlayers, player } = params;
        const { visitedPositions } = pathfindingData;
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
                player,
            };

            if (!this.pathAnalyzer.isValidPositionForPath(validationParams)) {
                continue;
            }

            const tile = terrain?.[nextPos.row]?.[nextPos.col];

            if (!tile) {
                continue;
            }

            const tileCost = this.pathAnalyzer.getTileCost(tile, player);
            const totalCost = currentCost + tileCost;

            const existingCost = pathfindingData.costToReach.get(nextKey);
            if (existingCost === undefined || totalCost < existingCost) {
                pathfindingData.costToReach.set(nextKey, totalCost);
                pathfindingData.previousPosition.set(nextKey, currentPos);
                pathfindingData.queue.push({ pos: nextPos, cost: totalCost });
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
