import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Context for pathfinding algorithm
 */
interface PathfindingContext {
    terrain: TerrainTile[][];
    objects: WorldObject[];
    objectMap: Map<string, WorldObject>;
    visitedPositions: Set<string>;
    costToReach: Map<string, number>;
    previousPosition: Map<string, GridCoordinate>;
}

/**
 * Service responsible for finding paths between positions on the game map
 */
@Injectable()
export class PathFinderService {
    private readonly logger = new Logger(PathFinderService.name);

    /**
     * Map of tile types to their movement costs
     * -1 means the tile is impassable
     */
    private readonly tileCosts: Record<TileType, number> = {
        [TileType.Ice]: 0,
        [TileType.Grass]: 1,
        [TileType.Door]: 1,
        [TileType.Water]: 2,
        [TileType.Wall]: -1,
    };

    /**
     * Find the shortest path from start to destination
     *
     * @param terrain The terrain grid
     * @param objects The world objects
     * @param start Starting position
     * @param destination Target position
     * @returns Array of positions representing the path (including start and destination), or empty array if no path found
     */
    findShortestPath(terrain: TerrainTile[][], objects: WorldObject[], start: GridCoordinate, destination: GridCoordinate): GridCoordinate[] {
        if (this.isSamePosition(start, destination)) {
            return [start];
        }

        const objectMap = this.createObjectMap(objects);
        const visitedPositions = new Set<string>();
        const costToReach = new Map<string, number>();
        const previousPosition = new Map<string, GridCoordinate>();

        const context: PathfindingContext = {
            terrain,
            objects,
            objectMap,
            visitedPositions,
            costToReach,
            previousPosition,
        };

        const found = this.runDijkstra(start, destination, context);
        if (!found) {
            return [];
        }

        return this.reconstructPath(start, destination, context.previousPosition);
    }

    /**
     * Calculate the movement cost for a specific position
     *
     * @param position Position to check
     * @param terrain The terrain grid
     * @returns Movement cost in points, or -1 if movement is not possible
     */
    calculateMovementCost(position: GridCoordinate, terrain: TerrainTile[][]): number {
        const tile = terrain[position.row][position.col];
        return this.getTileCost(tile);
    }

    /**
     * Run Dijkstra's algorithm to find the shortest path
     */
    private runDijkstra(start: GridCoordinate, destination: GridCoordinate, context: PathfindingContext): boolean {
        const directions = [
            { row: -1, col: 0 },
            { row: 0, col: 1 },
            { row: 1, col: 0 },
            { row: 0, col: -1 },
        ];

        const queue: { pos: GridCoordinate; cost: number }[] = [];

        const startKey = this.getPositionKey(start);
        context.costToReach.set(startKey, 0);
        queue.push({ pos: start, cost: 0 });

        while (queue.length > 0) {
            queue.sort((a, b) => a.cost - b.cost);
            const current = queue.shift();
            if (!current) continue;

            const currentPos = current.pos;
            const currentKey = this.getPositionKey(currentPos);

            if (context.visitedPositions.has(currentKey)) {
                continue;
            }

            context.visitedPositions.add(currentKey);

            if (this.isSamePosition(currentPos, destination)) {
                return true;
            }

            const pathContext = {
                currentPos,
                currentKey,
                directions,
                context,
                queue,
            };

            this.exploreNeighbors(pathContext);
        }

        return false;
    }

    /**
     * Explore neighboring positions for pathfinding
     */
    private exploreNeighbors(pathContext: {
        currentPos: GridCoordinate;
        currentKey: string;
        directions: { row: number; col: number }[];
        context: PathfindingContext;
        queue: { pos: GridCoordinate; cost: number }[];
    }): void {
        const { currentPos, currentKey, directions, context, queue } = pathContext;

        for (const dir of directions) {
            const nextPos: GridCoordinate = {
                row: currentPos.row + dir.row,
                col: currentPos.col + dir.col,
            };

            if (this.isOutOfBounds(nextPos, context.terrain)) {
                continue;
            }

            const tile = context.terrain[nextPos.row][nextPos.col];
            const nextKey = this.getPositionKey(nextPos);

            if (context.visitedPositions.has(nextKey)) {
                continue;
            }

            if (!this.isValidPositionForPath(nextPos, tile, context)) {
                continue;
            }

            const currentCost = context.costToReach.get(currentKey) ?? 0;
            const tileCost = this.getTileCost(tile);
            const totalCost = currentCost + tileCost;

            const existingCost = context.costToReach.get(nextKey);
            if (existingCost === undefined || totalCost < existingCost) {
                context.costToReach.set(nextKey, totalCost);
                context.previousPosition.set(nextKey, currentPos);
                queue.push({ pos: nextPos, cost: totalCost });
            }
        }
    }

    /**
     * Check if a position is valid for pathfinding
     */
    private isValidPositionForPath(position: GridCoordinate, tile: TerrainTile, context: PathfindingContext): boolean {
        const tileCost = this.getTileCost(tile);
        if (tileCost === -1) {
            return false;
        }

        const posKey = this.getPositionKey(position);
        const object = context.objectMap.get(posKey);
        if (object && this.isBlockingObject(object.type)) {
            return false;
        }

        if (tile.type === TileType.Door) {
            const doorObjects = context.objects.filter(
                (doorObj) => doorObj.position.row === position.row && doorObj.position.col === position.col && doorObj.type === ItemType.Gate,
            );

            if (doorObjects.length > 0) {
                return false;
            }
        }

        return true;
    }

    /**
     * Reconstruct the path from start to destination using the previousPosition map
     */
    private reconstructPath(start: GridCoordinate, destination: GridCoordinate, previousPosition: Map<string, GridCoordinate>): GridCoordinate[] {
        const path: GridCoordinate[] = [];
        let current = destination;
        path.unshift(current);

        while (!this.isSamePosition(current, start)) {
            const currentKey = this.getPositionKey(current);
            const prev = previousPosition.get(currentKey);
            if (!prev) {
                break;
            }
            path.unshift(prev);
            current = prev;
        }

        return path;
    }

    /**
     * Check if two positions are the same
     */
    private isSamePosition(a: GridCoordinate, b: GridCoordinate): boolean {
        return a.row === b.row && a.col === b.col;
    }

    /**
     * Get the movement cost for a specific terrain tile
     */
    private getTileCost(tile: TerrainTile): number {
        return this.tileCosts[tile.type];
    }

    /**
     * Helper to get position key for maps/sets
     */
    private getPositionKey(pos: GridCoordinate): string {
        return `${pos.row},${pos.col}`;
    }

    /**
     * Check if an object type blocks movement
     */
    private isBlockingObject(itemType: ItemType): boolean {
        const blockingTypes = [ItemType.Trap, ItemType.Gate];
        return blockingTypes.includes(itemType);
    }

    /**
     * Create a map of objects indexed by position key
     */
    private createObjectMap(objects: WorldObject[]): Map<string, WorldObject> {
        const objectMap = new Map<string, WorldObject>();
        for (const obj of objects) {
            objectMap.set(this.getPositionKey(obj.position), obj);
        }
        return objectMap;
    }

    /**
     * Check if a position is out of bounds on the terrain grid
     */
    private isOutOfBounds(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        return position.row < 0 || position.row >= terrain.length || position.col < 0 || position.col >= terrain[0].length;
    }
}
