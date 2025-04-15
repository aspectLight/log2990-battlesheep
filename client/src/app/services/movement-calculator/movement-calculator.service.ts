import { inject, Injectable } from '@angular/core';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { TerrainTile } from '@app/interfaces/game/terrain.interface';
import { PathCost } from '@app/interfaces/movement/path.interface';
import {
    BfsData,
    CandidatePositionParams,
    ExploreAdjacentPositionsParams,
    MovementCalculationParams,
    MovementCalculatorPositionValidationParams,
    PathFindParams,
    WorldMapContext,
} from '@app/interfaces/movement/pathfinding.interface';
import { SessionParticipant } from '@app/interfaces/player/player-state.interface';
import { PathAnalyzerService } from '@app/services/path-analyzer/path-analyzer.service';
import { PathFindingAlgorithmService } from '@app/services/path-finding-algorithm/path-finding-algorithm.service';
import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class MovementCalculatorService {
    private readonly pathFinder = inject(PathFindingAlgorithmService);
    private readonly gridPosition = inject(PathAnalyzerService);
    private readonly inventoryService = inject(PlayerInventoryService);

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
        const candidatePositions = this.findCandidatePositions(candidateParams);

        if (activePlayer) {
            movementOptions.activePlayer = activePlayer;
        }

        const validationParams: MovementCalculatorPositionValidationParams = {
            mapContext,
            candidates: candidatePositions,
            start: startPosition,
            options: movementOptions,
        };
        return this.validatePositions(validationParams);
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
            activePlayer,
        });

        if (path.path.length === 0) {
            return { path: [], cost: Infinity };
        }

        let cost = 0;
        for (let i = 1; i < path.path.length; i++) {
            const tile = terrain[path.path[i].row][path.path[i].col];
            cost += this.gridPosition.getTileCost(tile, activePlayer);
        }

        return { path: path.path, cost };
    }

    private validatePositions(params: MovementCalculatorPositionValidationParams): GridCoordinate[] {
        const { mapContext, candidates, start, options } = params;
        const { maxPoints, avoidPlayers, activePlayer } = options;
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
                activePlayer,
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
            this.exploreAdjacentPositions({
                position,
                cost,
                maxPoints,
                directions,
                terrain,
                bfs,
            });
        }

        return bfs.reachablePositions;
    }

    private exploreAdjacentPositions(params: ExploreAdjacentPositionsParams): void {
        const { position, cost, maxPoints, directions, terrain, bfs } = params;

        for (const direction of directions) {
            const nextPos: GridCoordinate = {
                row: position.row + direction.row,
                col: position.col + direction.col,
            };

            if (this.gridPosition.isOutOfBounds(nextPos, terrain)) {
                continue;
            }

            const tile = terrain[nextPos.row][nextPos.col];

            const tileCost = this.gridPosition.getTileCost(tile);
            if (tileCost < 0) {
                continue;
            }

            if (tileCost < 0 || (tile.type !== TileType.Wall && this.isPositionBlocked(nextPos, terrain))) {
                continue;
            }

            const totalCost = cost + tileCost;
            if (totalCost > maxPoints) {
                continue;
            }

            this.processBfsPosition(nextPos, totalCost, maxPoints, bfs);
        }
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

        if (tile.type === TileType.Wall && this.hasFlyingBootsItem()) {
            return false;
        }

        const tileCost = this.gridPosition.getTileCost(tile);
        return tileCost < 0;
    }

    private hasFlyingBootsItem(): boolean {
        return this.inventoryService.getInventoryItemTypes().includes(ItemType.FlyingBoots);
    }
}
