import { Injectable } from '@angular/core';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldMapData } from '@app/interfaces/game/game-state.interface';
import { MovementPathValidationResult } from '@app/interfaces/movement/path.interface';
import { MovementCalculationParams, MovementOptions, PathFindParams } from '@app/interfaces/movement/pathfinding.interface';
import { MovementCalculatorService } from '@app/services/movement-calculator/movement-calculator.service';
import { Attribute } from '@common/enums/attribute.enum';

@Injectable({
    providedIn: 'root',
})
export class PlayerMovementService {
    constructor(private readonly movementCalculator: MovementCalculatorService) {}

    calculatePossibleMovesForPlayer(worldMap: WorldMapData, playerId: string): GridCoordinate[] {
        const player = worldMap.participants.find((p) => p.id === playerId);

        if (!player || player.hasAbandoned) {
            return [];
        }

        const otherPlayers = worldMap.participants.filter((p) => p.id !== playerId && !p.hasAbandoned);

        const movementOptions: MovementOptions = {
            maxPoints: player.attributes[Attribute.Speed],
            avoidPlayers: otherPlayers,
        };

        const mapContext = {
            terrain: worldMap.terrain,
            objects: worldMap.objects,
        };

        const calculationParams: MovementCalculationParams = {
            mapContext,
            startPosition: player.position,
            movementOptions,
        };

        return this.movementCalculator.calculatePossibleMoves(calculationParams);
    }

    findShortestPath(worldMap: WorldMapData, playerId: string, destination: GridCoordinate): GridCoordinate[] {
        const player = worldMap.participants.find((p) => p.id === playerId);

        if (!player || player.hasAbandoned) {
            return [];
        }

        const otherPlayers = worldMap.participants.filter((p) => p.id !== playerId && !p.hasAbandoned);

        const mapContext = {
            terrain: worldMap.terrain,
            objects: worldMap.objects,
        };

        const pathParams: PathFindParams = {
            mapContext,
            start: player.position,
            end: destination,
            avoidPlayers: otherPlayers,
        };

        const pathResult = this.movementCalculator.findPath(pathParams);
        return pathResult.path;
    }

    validateAndCalculateMovementPath(worldMap: WorldMapData, playerId: string, destination: GridCoordinate): MovementPathValidationResult {
        const player = worldMap.participants.find((p) => p.id === playerId);

        if (!player || player.hasAbandoned) {
            return { valid: false };
        }

        const validDestinations = this.calculatePossibleMovesForPlayer(worldMap, playerId);
        const isValidDestination = validDestinations.some((pos) => pos.row === destination.row && pos.col === destination.col);

        if (!isValidDestination) {
            return { valid: false };
        }

        const otherPlayers = worldMap.participants.filter((p) => p.id !== playerId && !p.hasAbandoned);

        const mapContext = {
            terrain: worldMap.terrain,
            objects: worldMap.objects,
        };

        const pathParams: PathFindParams = {
            mapContext,
            start: player.position,
            end: destination,
            avoidPlayers: otherPlayers,
        };

        const pathResult = this.movementCalculator.findPath(pathParams);
        const availableMovementPoints = player.attributes[Attribute.Speed];

        if (pathResult.path.length === 0 || pathResult.cost > availableMovementPoints) {
            return { valid: false };
        }

        const newMovementPoints = availableMovementPoints - pathResult.cost;

        return {
            valid: true,
            path: pathResult.path,
            cost: pathResult.cost,
            newMovementPoints,
        };
    }
}
