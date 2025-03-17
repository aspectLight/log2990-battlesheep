// import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
// import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
// import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
// import { PathFinderService } from '@app/modules/live-session/services/path-finder.service';
// import { ItemType } from '@common/enums/item.enum';
// import { TileType } from '@common/enums/tile.enum';
// import { Injectable, Logger } from '@nestjs/common';

// export interface MovementCalculationContext {
//     terrain: TerrainTile[][];
//     objects: WorldObject[];
//     objectMap: Map<string, WorldObject>;
//     movementPoints: number;
//     visitedPositions: Set<string>;
//     costToReach: Map<string, number>;
//     reachablePositions: GridCoordinate[];
// }

// @Injectable()
// export class MovementCalculationService {
//     private readonly logger = new Logger(MovementCalculationService.name);

//     private readonly tileCosts: Record<TileType, number> = {
//         [TileType.Ice]: 0,
//         [TileType.Grass]: 1,
//         [TileType.Door]: 1,
//         [TileType.Water]: 2,
//         [TileType.Wall]: -1,
//     };

//     constructor(private readonly pathFinder: PathFinderService) {}

//     /**
//      * Calculate all possible positions a player can move to based on their movement points
//      *
//      * @param terrain The terrain grid
//      * @param objects The world objects
//      * @param currentPosition Player's current position
//      * @param movementPoints Available movement points
//      * @param otherPlayers Optional array of other players to avoid during pathfinding
//      * @returns Array of reachable positions
//      */
//     calculatePossibleMoves(
//         terrain: TerrainTile[][],
//         objects: WorldObject[],
//         currentPosition: GridCoordinate,
//         movementPoints: number,
//         otherPlayers?: SessionParticipant[],
//     ): GridCoordinate[] {
//         if (movementPoints <= 0) {
//             return [];
//         }

//         this.logger.log(
//             `Calculating moves for player at (${currentPosition.col},${currentPosition.row}) with ${movementPoints} points` +
//                 (otherPlayers ? ` (${otherPlayers.length} other players)` : ''),
//         );

//         const candidatePositions = this.getInitialCandidatePositions(terrain, objects, currentPosition, movementPoints);

//         const validPositions: GridCoordinate[] = [];

//         for (const position of candidatePositions) {
//             if (position.row === currentPosition.row && position.col === currentPosition.col) {
//                 continue;
//             }

//             if (otherPlayers && this.isPositionOccupied(position, otherPlayers)) {
//                 this.logger.debug(`Position (${position.row},${position.col}) is occupied by another player - skipping`);
//                 continue;
//             }

//             const path = this.pathFinder.findShortestPath(terrain, objects, currentPosition, position, otherPlayers);

//             if (path.length > 0) {
//                 let totalCost = 0;
//                 for (let i = 1; i < path.length; i++) {
//                     const pos = path[i];
//                     const tileCost = this.getTileCost(terrain[pos.row][pos.col]);
//                     totalCost += tileCost;
//                 }

//                 if (totalCost <= movementPoints) {
//                     validPositions.push(position);
//                 } else {
//                     this.logger.debug(
//                         `Position (${position.row},${position.col}) requires ${totalCost} movement points but only ${movementPoints} available - skipping`,
//                     );
//                 }
//             } else {
//                 this.logger.debug(`No valid path found to position (${position.row},${position.col}) - skipping`);
//             }
//         }

//         this.logger.log(`Found ${validPositions.length} valid reachable positions`);
//         return validPositions;
//     }

//     /**
//      * Find the shortest path from start to destination
//      * @param terrain The terrain grid
//      * @param objects The world objects
//      * @param start Starting position
//      * @param destination Target position
//      * @param otherPlayers Optional array of other players to avoid during pathfinding
//      * @returns Array of positions representing the path
//      */
//     findShortestPath(
//         terrain: TerrainTile[][],
//         objects: WorldObject[],
//         start: GridCoordinate,
//         destination: GridCoordinate,
//         otherPlayers?: SessionParticipant[],
//     ): GridCoordinate[] {
//         return this.pathFinder.findShortestPath(terrain, objects, start, destination, otherPlayers);
//     }

//     /**
//      * Calculate the movement cost between two positions
//      */
//     calculateMovementCost(end: GridCoordinate, terrain: TerrainTile[][]): number {
//         return this.pathFinder.calculateMovementCost(end, terrain);
//     }

//     /**
//      * Finds a valid respawn position for a player
//      * @param spawnPoint The player's original spawn point
//      * @param allPlayers All players in the session (to check for collisions)
//      * @returns A valid position for respawn
//      */
//     findValidRespawnPosition(spawnPoint: GridCoordinate, allPlayers: SessionParticipant[]): GridCoordinate {
//         if (!this.isPositionOccupied(spawnPoint, allPlayers)) {
//             return { ...spawnPoint };
//         }

//         const offsets = [
//             { row: -1, col: 0 },
//             { row: 1, col: 0 },
//             { row: 0, col: -1 },
//             { row: 0, col: 1 },
//             { row: -1, col: -1 },
//             { row: -1, col: 1 },
//             { row: 1, col: -1 },
//             { row: 1, col: 1 },
//         ];

//         for (const offset of offsets) {
//             const position: GridCoordinate = {
//                 row: spawnPoint.row + offset.row,
//                 col: spawnPoint.col + offset.col,
//             };

//             if (!this.isPositionOccupied(position, allPlayers)) {
//                 return position;
//             }
//         }

//         return {
//             row: spawnPoint.row + 2,
//             col: spawnPoint.col + 2,
//         };
//     }

//     /**
//      * Checks if a position is occupied by any player
//      * @param position The position to check
//      * @param players All players in the session
//      * @returns True if the position is occupied, false otherwise
//      */
//     isPositionOccupied(position: GridCoordinate, players: SessionParticipant[]): boolean {
//         return players.some((player) => player.position.row === position.row && player.position.col === position.col);
//     }

//     /**
//      * Check if a position is blocked by terrain or objects
//      */
//     isPositionBlocked(position: GridCoordinate, tile: TerrainTile, context: MovementCalculationContext): boolean {
//         const posKey = this.getPositionKey(position);
//         const object = context.objectMap.get(posKey);

//         if (object && this.isBlockingObject(object.type)) {
//             return true;
//         }

//         if (tile.type === TileType.Door) {
//             const doorObjects = context.objects.filter(
//                 (doorObj) => doorObj.position.row === position.row && doorObj.position.col === position.col && doorObj.type === ItemType.Gate,
//             );

//             if (doorObjects.length > 0) {
//                 return true;
//             }
//         }

//         return false;
//     }

//     /**
//      * Check if a position is out of bounds on the terrain grid
//      */
//     isOutOfBounds(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
//         return position.row < 0 || position.row >= terrain.length || position.col < 0 || position.col >= terrain[0].length;
//     }

//     /**
//      * Get the movement cost for a specific terrain tile
//      */
//     private getTileCost(tile: TerrainTile): number {
//         return this.tileCosts[tile.type];
//     }

//     /**
//      * Helper to get position key for maps/sets
//      */
//     private getPositionKey(pos: GridCoordinate): string {
//         return `${pos.row},${pos.col}`;
//     }

//     /**
//      * Check if an object type blocks movement
//      */
//     private isBlockingObject(itemType: ItemType): boolean {
//         const blockingTypes = [ItemType.Trap, ItemType.Gate];
//         return blockingTypes.includes(itemType);
//     }

//     /**
//      * Create a map of objects indexed by position key
//      */
//     private createObjectMap(objects: WorldObject[]): Map<string, WorldObject> {
//         const objectMap = new Map<string, WorldObject>();
//         for (const obj of objects) {
//             objectMap.set(this.getPositionKey(obj.position), obj);
//         }
//         return objectMap;
//     }

//     /**
//      * Initialize BFS data structures
//      */
//     private initializeBfs(startPosition: GridCoordinate, context: MovementCalculationContext): void {
//         const posKey = this.getPositionKey(startPosition);
//         context.visitedPositions.add(posKey);
//         context.costToReach.set(posKey, 0);
//     }

//     /**
//      * Gets initial candidate positions using BFS (to be further filtered)
//      */
//     private getInitialCandidatePositions(
//         terrain: TerrainTile[][],
//         objects: WorldObject[],
//         currentPosition: GridCoordinate,
//         movementPoints: number,
//     ): GridCoordinate[] {
//         const visitedPositions = new Set<string>();
//         const costToReach = new Map<string, number>();
//         const reachablePositions: GridCoordinate[] = [];
//         const objectMap = this.createObjectMap(objects);

//         const context: MovementCalculationContext = {
//             terrain,
//             objects,
//             objectMap,
//             movementPoints,
//             visitedPositions,
//             costToReach,
//             reachablePositions,
//         };

//         this.initializeBfs(currentPosition, context);
//         this.runBfs(currentPosition, context);
//         return [...reachablePositions];
//     }

//     /**
//      * Run the BFS algorithm to find all reachable positions
//      */
//     private runBfs(startPosition: GridCoordinate, context: MovementCalculationContext): void {
//         const queue: [GridCoordinate, number][] = [[startPosition, context.movementPoints]];
//         const directions = [
//             { row: -1, col: 0 },
//             { row: 0, col: 1 },
//             { row: 1, col: 0 },
//             { row: 0, col: -1 },
//         ];

//         while (queue.length > 0) {
//             const current = queue.shift();
//             if (!current) continue;

//             const [currentPos, remainingPoints] = current;
//             this.processNeighbors(currentPos, remainingPoints, directions, context, queue);
//         }
//     }

//     /**
//      * Process all neighboring positions in the BFS algorithm
//      */
//     private processNeighbors(
//         currentPos: GridCoordinate,
//         remainingPoints: number,
//         directions: { row: number; col: number }[],
//         context: MovementCalculationContext,
//         queue: [GridCoordinate, number][],
//     ): void {
//         const currentPosKey = this.getPositionKey(currentPos);
//         const currentCost = context.costToReach.get(currentPosKey);
//         if (currentCost === undefined) return;

//         for (const dir of directions) {
//             const nextPos: GridCoordinate = {
//                 row: currentPos.row + dir.row,
//                 col: currentPos.col + dir.col,
//             };

//             if (this.isOutOfBounds(nextPos, context.terrain)) {
//                 continue;
//             }

//             const tile = context.terrain[nextPos.row][nextPos.col];
//             if (this.isPositionBlocked(nextPos, tile, context)) {
//                 continue;
//             }

//             const tileCost = this.getTileCost(tile);
//             if (tileCost === -1) {
//                 continue;
//             }

//             const bfsContext = {
//                 currentPos,
//                 nextPos,
//                 currentCost,
//                 tileCost,
//                 remainingPoints,
//                 context,
//                 queue,
//             };

//             this.processValidPosition(bfsContext);
//         }
//     }

//     /**
//      * Process a valid position in the BFS algorithm
//      */
//     private processValidPosition(bfsContext: {
//         currentPos: GridCoordinate;
//         nextPos: GridCoordinate;
//         currentCost: number;
//         tileCost: number;
//         remainingPoints: number;
//         context: MovementCalculationContext;
//         queue: [GridCoordinate, number][];
//     }): void {
//         const { nextPos, currentCost, tileCost, remainingPoints, context, queue } = bfsContext;
//         const posKey = this.getPositionKey(nextPos);
//         const totalCost = currentCost + tileCost;

//         if (totalCost > context.movementPoints) {
//             return;
//         }

//         const newRemainingPoints = remainingPoints - tileCost;
//         const existingCost = context.costToReach.get(posKey);

//         if (this.shouldSkipPosition(posKey, existingCost, totalCost, context)) {
//             return;
//         }

//         this.addPositionToReachable({
//             nextPos,
//             posKey,
//             totalCost,
//             newRemainingPoints,
//             context,
//             queue,
//         });
//     }

//     /**
//      * Determine if a position should be skipped during BFS
//      */
//     private shouldSkipPosition(posKey: string, existingCost: number | undefined, totalCost: number, context: MovementCalculationContext): boolean {
//         return context.visitedPositions.has(posKey) && existingCost !== undefined && existingCost <= totalCost;
//     }

//     /**
//      * Add a position to the reachable positions list and queue if needed
//      */
//     private addPositionToReachable(params: {
//         nextPos: GridCoordinate;
//         posKey: string;
//         totalCost: number;
//         newRemainingPoints: number;
//         context: MovementCalculationContext;
//         queue: [GridCoordinate, number][];
//     }): void {
//         const { nextPos, posKey, totalCost, newRemainingPoints, context, queue } = params;

//         context.visitedPositions.add(posKey);
//         context.costToReach.set(posKey, totalCost);
//         context.reachablePositions.push(nextPos);

//         if (newRemainingPoints > 0) {
//             queue.push([nextPos, newRemainingPoints]);
//         }
//     }
// }
