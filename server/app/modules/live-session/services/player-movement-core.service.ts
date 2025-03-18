import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { GridPositionService } from '@app/modules/live-session/services/grid-position.service';
import { MovementCalculatorService, MovementOptions } from '@app/modules/live-session/services/movement-calculator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager.service';
import { PlayerAttributeUpdatedEventDto } from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger } from '@nestjs/common';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

@Injectable()
export class PlayerMovementCoreService {
    private readonly logger = new Logger(PlayerMovementCoreService.name);

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly playerManager: PlayerManager,
        private readonly movementCalculator: MovementCalculatorService,
        private readonly gridPosition: GridPositionService,
    ) {}

    handlePlayerTurnTransition(
        channelId: string,
        playerId: string,
    ): {
        success: boolean;
        possibleMoves: GridCoordinate[];
        attributeUpdates: PlayerAttributeUpdatedEventDto[];
    } {
        this.logger.log(`Handling coordinated turn transition for player ${playerId} in channel ${channelId}`);

        const failureResult = {
            success: false,
            possibleMoves: [],
            attributeUpdates: [],
        };

        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) {
            this.logger.warn(`Could not find player ${playerId} after attribute reset`);
            return failureResult;
        }

        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Session ${channelId} not found`);
            return failureResult;
        }

        const possibleMoves = this.calculatePossibleMoves(session, playerId);

        const attributeUpdates: PlayerAttributeUpdatedEventDto[] = [];
        Object.values(Attribute).forEach((attribute) => {
            const maxValue = player.maxAttributes[attribute];
            attributeUpdates.push({
                channelId,
                playerId,
                attributeType: attribute,
                newValue: maxValue,
            });
        });

        this.logger.log(`Successfully prepared turn transition for player ${playerId} with ${possibleMoves.length} possible moves`);

        return {
            success: true,
            possibleMoves,
            attributeUpdates,
        };
    }

    calculatePossibleMovesForPlayer(channelId: string, playerId: string): GridCoordinate[] {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot calculate possible moves: Session ${channelId} not found`);
            return [];
        }

        return this.calculatePossibleMoves(session, playerId);
    }

    findRespawnPosition(channelId: string, playerId: string, allPlayers: SessionParticipant[]): { success: boolean; newPosition?: GridCoordinate } {
        const player = allPlayers.find((p) => p.id === playerId);
        if (!player) {
            this.logger.warn(`Player ${playerId} not found for respawn position calculation`);
            return { success: false };
        }

        const activePlayers = allPlayers.filter((p) => !p.hasAbandoned);

        this.logger.log(`Finding respawn position for player ${playerId} at spawn point ${JSON.stringify(player.spawnPoint)}`);
        const newPosition = this.gridPosition.findRespawnPosition(player.spawnPoint, activePlayers);

        return { success: true, newPosition };
    }

    updatePlayerPosition(channelId: string, playerId: string, position: GridCoordinate): boolean {
        return this.playerManager.updatePosition(channelId, playerId, position);
    }

    validateAndCalculateMovementPath(
        channelId: string,
        playerId: string,
        destination: GridCoordinate,
    ): {
        valid: boolean;
        path?: GridCoordinate[];
        cost?: number;
        newMovementPoints?: number;
    } {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Session ${channelId} not found`);
            return { valid: false };
        }

        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) {
            this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
            return { valid: false };
        }

        const validDestinations = this.calculatePossibleMoves(session, playerId);
        const isValidDestination = validDestinations.some((pos) => pos.row === destination.row && pos.col === destination.col);

        if (!isValidDestination) {
            this.logger.warn(`Invalid destination for player ${playerId}: (${destination.row},${destination.col})`);
            return { valid: false };
        }

        const otherPlayers = session.participants.filter((p) => p.id !== playerId && !p.hasAbandoned);

        const mapContext = {
            terrain: session.worldMap.terrain,
            objects: session.worldMap.objects,
        };

        const pathResult = this.movementCalculator.findPath(mapContext, player.position, destination, otherPlayers);

        if (pathResult.path.length === 0) {
            this.logger.warn(`No path found for player ${playerId} to ${JSON.stringify(destination)}`);
            return { valid: false };
        }

        const totalCost = pathResult.cost;
        const availableMovementPoints = player.attributes[Attribute.Speed];

        if (totalCost > availableMovementPoints) {
            this.logger.warn(`Not enough movement points for player ${playerId}: needed ${totalCost}, has ${availableMovementPoints}`);
            return { valid: false };
        }

        const newMovementPoints = availableMovementPoints - totalCost;

        return {
            valid: true,
            path: pathResult.path,
            cost: totalCost,
            newMovementPoints,
        };
    }

    updateMovementPoints(channelId: string, playerId: string, newPoints: number): boolean {
        return this.playerManager.updateMovementPoints(channelId, playerId, newPoints);
    }

    calculatePossibleMoves(session: LiveSession, playerId: string): GridCoordinate[] {
        const player = session.participants.find((p) => p.id === playerId);

        if (!player) {
            this.logger.warn(`Cannot calculate possible moves: Player ${playerId} not found in session`);
            return [];
        }

        const otherPlayers = session.participants.filter((p) => p.id !== playerId && !p.hasAbandoned);

        const movementOptions: MovementOptions = {
            maxPoints: player.attributes[Attribute.Speed],
            avoidPlayers: otherPlayers,
        };

        const possibleMoves = this.movementCalculator.calculatePossibleMoves(
            session.worldMap.terrain,
            session.worldMap.objects,
            player.position,
            movementOptions,
        );

        this.logger.debug(
            `Calculated ${possibleMoves.length} possible moves for player ${playerId}` +
                ` at position (${player.position.row},${player.position.col})` +
                ` with ${player.attributes[Attribute.Speed]} movement points`,
        );

        return possibleMoves;
    }
}
