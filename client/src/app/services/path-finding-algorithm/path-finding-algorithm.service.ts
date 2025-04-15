import { inject, Injectable } from '@angular/core';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldObject } from '@app/interfaces/game/game-state.interface';
import { TerrainContext, TerrainTile } from '@app/interfaces/game/terrain.interface';
import { PathResult } from '@app/interfaces/movement/path.interface';
import {
    NeighborExplorationParams,
    PathfindingData,
    PathReconstructionParams,
    PathSearchParams,
    PositionProcessingParams,
    PositionValidationParams,
    QueueItem,
    ShortestPathParams,
} from '@app/interfaces/movement/pathfinding.interface';
import { SessionParticipant } from '@app/interfaces/player/player-state.interface';
import { PathAnalyzerService } from '@app/services/path-analyzer/path-analyzer.service';
import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class PathFindingAlgorithmService {
    private readonly pathAnalyzer = inject(PathAnalyzerService);
    private readonly inventoryService = inject(PlayerInventoryService);

    findShortestPath(params: ShortestPathParams): PathResult {
        const { terrain, objects, start, destination, otherPlayers } = params;

        const earlyResult = this.checkEarlyReturnConditions(start, destination, otherPlayers);
        if (earlyResult) {
            return earlyResult;
        }

        const terrainContext = this.initializeTerrainContext(terrain, objects);
        const pathfindingData = this.initializePathfindingData(start);

        const pathParams: PathSearchParams = {
            start,
            destination,
            terrainContext,
            pathfindingData,
            otherPlayers,
        };

        const found = this.runDijkstra(pathParams);

        return this.processPathfindingResults(found, start, destination, pathfindingData, terrain);
    }

    private checkEarlyReturnConditions(start: GridCoordinate, destination: GridCoordinate, otherPlayers?: SessionParticipant[]): PathResult | null {
        if (this.pathAnalyzer.isSamePosition(start, destination)) return { path: [start], cost: 0 };
        if (otherPlayers && this.pathAnalyzer.isPositionOccupiedByPlayer(destination, otherPlayers)) return { path: [], cost: Infinity };
        return null;
    }

    private initializeTerrainContext(terrain: TerrainTile[][], objects: WorldObject[]): TerrainContext {
        const objectMap = this.pathAnalyzer.createObjectMap(objects);
        return {
            terrain,
            objects,
            objectMap,
        };
    }

    private initializePathfindingData(start: GridCoordinate): PathfindingData {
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

    private processPathfindingResults(
        found: boolean,
        start: GridCoordinate,
        destination: GridCoordinate,
        pathfindingData: PathfindingData,
        terrain: TerrainTile[][],
    ): PathResult {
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
        const directions = this.getDirectionsForPathfinding();

        while (pathfindingData.queue.length > 0) {
            this.sortQueueByLowestCost(pathfindingData.queue);

            const current = pathfindingData.queue.shift();
            if (!current) continue;

            if (this.shouldSkipPosition(current.pos, start, pathfindingData.visitedPositions)) {
                continue;
            }

            this.markPositionAsVisited(current.pos, pathfindingData.visitedPositions);

            if (this.isDestinationReached(current.pos, destination)) {
                return true;
            }

            const neighborExplorationParams = this.createNeighborParams(current, directions, terrainContext, pathfindingData, otherPlayers);

            this.processNeighbors(neighborExplorationParams);
        }

        return false;
    }

    private createNeighborParams(
        current: QueueItem,
        directions: GridCoordinate[],
        terrainContext: TerrainContext,
        pathfindingData: PathfindingData,
        otherPlayers?: SessionParticipant[],
    ): NeighborExplorationParams {
        const currentPos = current.pos;
        const currentKey = this.pathAnalyzer.getPositionKey(currentPos);
        const currentCost = pathfindingData.costToReach.get(currentKey) ?? 0;

        return {
            currentPos,
            currentCost,
            directions,
            terrainContext,
            pathfindingData,
            otherPlayers,
        };
    }

    private getDirectionsForPathfinding(): GridCoordinate[] {
        return [
            { row: -1, col: 0 },
            { row: 0, col: 1 },
            { row: 1, col: 0 },
            { row: 0, col: -1 },
        ];
    }

    private sortQueueByLowestCost(queue: QueueItem[]): void {
        queue.sort((a, b) => a.cost - b.cost);
    }

    private shouldSkipPosition(position: GridCoordinate, start: GridCoordinate, visitedPositions: Set<string>): boolean {
        const positionKey = this.pathAnalyzer.getPositionKey(position);
        const startKey = this.pathAnalyzer.getPositionKey(start);

        return visitedPositions.has(positionKey) && positionKey !== startKey;
    }

    private markPositionAsVisited(position: GridCoordinate, visitedPositions: Set<string>): void {
        const positionKey = this.pathAnalyzer.getPositionKey(position);
        visitedPositions.add(positionKey);
    }

    private isDestinationReached(currentPos: GridCoordinate, destination: GridCoordinate): boolean {
        return this.pathAnalyzer.isSamePosition(currentPos, destination);
    }

    private processNeighbors(params: NeighborExplorationParams): void {
        const { currentPos, currentCost, directions, terrainContext, pathfindingData, otherPlayers } = params;
        const { visitedPositions } = pathfindingData;

        for (const dir of directions) {
            const nextPos = this.calculateNextPosition(currentPos, dir);
            const nextKey = this.pathAnalyzer.getPositionKey(nextPos);

            if (this.isPositionAlreadyVisited(nextKey, visitedPositions)) {
                continue;
            }

            if (!this.isValidNextPosition(nextPos, terrainContext, otherPlayers)) {
                continue;
            }

            const positionParams: PositionProcessingParams = {
                nextPos,
                currentPos,
                currentCost,
                nextKey,
                pathfindingData,
                terrainContext,
            };

            this.processCostAndUpdatePath(positionParams);
        }
    }

    private calculateNextPosition(currentPos: GridCoordinate, direction: GridCoordinate): GridCoordinate {
        return {
            row: currentPos.row + direction.row,
            col: currentPos.col + direction.col,
        };
    }

    private isPositionAlreadyVisited(positionKey: string, visitedPositions: Set<string>): boolean {
        return visitedPositions.has(positionKey);
    }

    private isValidNextPosition(position: GridCoordinate, terrainContext: TerrainContext, otherPlayers?: SessionParticipant[]): boolean {
        if (this.isWallTile(position, terrainContext.terrain) && this.hasFlyingBootsItem()) {
            if (
                this.pathAnalyzer.isOutOfBounds(position, terrainContext.terrain) ||
                (otherPlayers && this.pathAnalyzer.isPositionOccupiedByPlayer(position, otherPlayers))
            ) {
                return false;
            }
            return true;
        }

        const validationParams: PositionValidationParams = {
            position,
            terrainContext,
            otherPlayers,
        };

        return this.pathAnalyzer.isValidPositionForPath(validationParams);
    }

    private isWallTile(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        if (this.pathAnalyzer.isOutOfBounds(position, terrain)) {
            return false;
        }

        const tile = terrain[position.row][position.col];
        return tile.type === TileType.Wall;
    }

    private hasFlyingBootsItem(): boolean {
        return this.inventoryService.getInventoryItemTypes().includes(ItemType.FlyingBoots);
    }

    private processCostAndUpdatePath(params: PositionProcessingParams): void {
        const { nextPos, currentPos, currentCost, nextKey, pathfindingData, terrainContext } = params;
        const { costToReach } = pathfindingData;

        const tileCost = this.calculateTileCost(nextPos, terrainContext.terrain);

        const totalCost = currentCost + tileCost;

        const shouldUpdatePath = this.shouldUpdatePathData(nextKey, totalCost, costToReach);
        if (shouldUpdatePath) {
            this.updatePathData(nextKey, totalCost, currentPos, nextPos, pathfindingData);
        }
    }

    private calculateTileCost(position: GridCoordinate, terrain: TerrainTile[][]): number {
        if (this.pathAnalyzer.isOutOfBounds(position, terrain)) {
            return Infinity;
        }

        const tile = terrain[position.row][position.col];

        if (tile.type === TileType.Wall && this.hasFlyingBootsItem()) {
            return 1;
        }

        return this.pathAnalyzer.getTileCost(tile);
    }

    private shouldUpdatePathData(positionKey: string, newCost: number, costMap: Map<string, number>): boolean {
        const existingCost = costMap.get(positionKey);
        return existingCost === undefined || newCost < existingCost;
    }

    private updatePathData(
        positionKey: string,
        totalCost: number,
        currentPos: GridCoordinate,
        nextPos: GridCoordinate,
        pathfindingData: PathfindingData,
    ): void {
        const { costToReach, previousPosition } = pathfindingData;

        costToReach.set(positionKey, totalCost);
        previousPosition.set(positionKey, currentPos);

        const queueItem: QueueItem = { pos: nextPos, cost: totalCost };
        this.addToQueue(queueItem, pathfindingData);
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
