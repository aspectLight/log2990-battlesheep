import { inject, Injectable } from '@angular/core';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldMapData } from '@app/interfaces/game/game-state.interface';
import { MovementCalculationParams, MovementOptions } from '@app/interfaces/movement/pathfinding.interface';
import { MovementCalculatorService } from '@app/services/movement-calculator/movement-calculator.service';
import { Attribute } from '@common/enums/attribute.enum';

@Injectable({
    providedIn: 'root',
})
export class PlayerMovementService {
    private readonly movementCalculator = inject(MovementCalculatorService);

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
            activePlayer: player,
        };

        return this.movementCalculator.calculatePossibleMoves(calculationParams);
    }
}
