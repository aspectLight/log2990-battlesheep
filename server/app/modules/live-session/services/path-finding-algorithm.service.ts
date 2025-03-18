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

    /**
     * Finds the shortest path between two points using Dijkstra's algorithm
     */
    findShortestPath(params: ShortestPathParams): PathResult {
        const { terrain, objects, start, destination, otherPlayers } = params;

        // If start and destination are the same, return single point path
        if (this.pathAnalyzer.isSamePosition(start, destination)) {
            return { path: [start], cost: 0 };
        }

        // Check if destination is occupied by another player
        if (otherPlayers && this.pathAnalyzer.isPositionOccupiedByPlayer(destination, otherPlayers)) {
            this.logger.debug(`Destination (${destination.row},${destination.col}) is occupied by another player`);
            return { path: [], cost: Infinity };
        }

        // Initialize terrain context and pathfinding data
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

        // Find path using Dijkstra's algorithm
        const pathParams: PathSearchParams = {
            start,
            destination,
            terrainContext,
            pathfindingData,
            otherPlayers,
        };

        const found = this.runDijkstra(pathParams);

        // If no path found, return empty path
        if (!found) {
            return { path: [], cost: Infinity };
        }

        // Reconstruct path and calculate cost
        const reconstructionParams: PathReconstructionParams = {
            start,
            destination,
            previousPosition: pathfindingData.previousPosition,
        };

        const path = this.reconstructPath(reconstructionParams);
        const cost = this.calculatePathCost(path, terrain);

        // Ensure cost is at least 1 for a valid path with more than one point
        const finalCost = path.length > 1 ? Math.max(cost, 1) : cost;

        return { path, cost: finalCost };
    }

    /**
     * Calculates the total cost of a path
     */
    private calculatePathCost(path: GridCoordinate[], terrain: TerrainTile[][]): number {
        // If the path has only one point or is empty, the cost is 0
        if (path.length <= 1) {
            return 0;
        }

        let cost = 0;

        // Calculate cost of each step in the path
        for (let i = 1; i < path.length; i++) {
            const tileCost = this.pathAnalyzer.calculateMovementCost(path[i], terrain);
            cost += tileCost;
        }

        // Ensure minimum cost of 1 for a valid path
        return Math.max(cost, 1);
    }

    /**
     * Runs Dijkstra's algorithm to find the shortest path
     */
    private runDijkstra(params: PathSearchParams): boolean {
        const { start, destination, terrainContext, pathfindingData, otherPlayers } = params;
        const { visitedPositions, costToReach, queue } = pathfindingData;

        if (otherPlayers && otherPlayers.length > 0) {
            this.logger.debug(`Pathfinding with ${otherPlayers.length} other players as obstacles`);
        }

        // Define possible movement directions
        const directions = [
            { row: -1, col: 0 }, // Up
            { row: 0, col: 1 }, // Right
            { row: 1, col: 0 }, // Down
            { row: 0, col: -1 }, // Left
        ];

        // Set cost of start position to 0
        const startKey = this.pathAnalyzer.getPositionKey(start);
        costToReach.set(startKey, 0);

        // Process queue until empty
        while (queue.length > 0) {
            // Sort queue by cost (priority queue)
            queue.sort((a, b) => a.cost - b.cost);

            // Get next position from queue
            const current = queue.shift();
            if (!current) continue;

            const currentPos = current.pos;
            const currentKey = this.pathAnalyzer.getPositionKey(currentPos);

            // Skip if already visited (except start position)
            if (visitedPositions.has(currentKey) && currentKey !== startKey) {
                continue;
            }

            // Mark current position as visited
            visitedPositions.add(currentKey);

            // Check if we reached the destination
            if (this.pathAnalyzer.isSamePosition(currentPos, destination)) {
                return true;
            }

            // Get current cost
            const currentCost = costToReach.get(currentKey) ?? 0;

            // Explore neighbors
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

    /**
     * Explores neighboring positions and updates the path data
     */
    private exploreNeighbors(params: NeighborExplorationParams): void {
        const { currentPos, currentCost, directions, terrainContext, pathfindingData, otherPlayers } = params;
        const { costToReach, previousPosition, visitedPositions } = pathfindingData;
        const { terrain } = terrainContext;

        // Check each direction
        for (const dir of directions) {
            const nextPos: GridCoordinate = {
                row: currentPos.row + dir.row,
                col: currentPos.col + dir.col,
            };

            const nextKey = this.pathAnalyzer.getPositionKey(nextPos);

            // Skip if already visited
            if (visitedPositions.has(nextKey)) {
                continue;
            }

            // Check if position is valid for pathing
            const validationParams: PositionValidationParams = {
                position: nextPos,
                terrainContext,
                otherPlayers,
            };

            if (!this.pathAnalyzer.isValidPositionForPath(validationParams)) {
                continue;
            }

            // Make sure position is valid before accessing terrain data
            if (
                nextPos.row < 0 ||
                nextPos.row >= terrain.length ||
                nextPos.col < 0 ||
                terrain[nextPos.row] === undefined ||
                nextPos.col >= terrain[nextPos.row].length
            ) {
                continue;
            }

            // Get tile and calculate cost
            const tile = terrain[nextPos.row][nextPos.col];
            if (!tile) {
                continue;
            }

            const tileCost = this.pathAnalyzer.getTileCost(tile);

            // Ensure minimum cost of 1 per tile
            const stepCost = Math.max(tileCost, 1);
            const totalCost = currentCost + stepCost;

            // Update cost if better path found
            const existingCost = costToReach.get(nextKey);
            if (existingCost === undefined || totalCost < existingCost) {
                costToReach.set(nextKey, totalCost);
                previousPosition.set(nextKey, currentPos);
                const queueItem = { pos: nextPos, cost: totalCost };
                this.addToQueue(queueItem, pathfindingData);
            }
        }
    }

    /**
     * Adds a position to the queue for processing
     */
    private addToQueue(item: QueueItem, pathfindingData: PathfindingData): void {
        pathfindingData.queue.push(item);
    }

    /**
     * Reconstructs the path from start to destination
     */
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
