import {
    MovementCalculationParams,
    MovementOptions,
    MovementPathValidationResult,
    PathFindParams,
} from '@app/modules/live-session/interfaces/movement.interface';
import {
    DestinationValidationParams,
    PathValidationParams,
    TeleportValidationParams,
} from '@app/modules/live-session/interfaces/validation-result.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { MovementCalculatorService } from '@app/modules/live-session/services/movement-calculator/movement-calculator.service';
import { PathAnalyzerService } from '@app/modules/live-session/services/path-analyzer/path-analyzer.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class PlayerMovementCoreService {
    private readonly logger = new Logger(PlayerMovementCoreService.name);

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly playerManager: PlayerManager,
        private readonly movementCalculator: MovementCalculatorService,
        private readonly pathAnalyzer: PathAnalyzerService,
    ) {}

    calculatePossibleMovesForPlayer(channelId: string, playerId: string): GridCoordinate[] {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return [];
        }

        return this.calculatePossibleMoves(session, playerId);
    }

    updatePlayerPosition(channelId: string, playerId: string, position: GridCoordinate): boolean {
        return this.playerManager.updatePosition(channelId, playerId, position);
    }

    teleportPlayer(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        this.logger.log(`Attempting to teleport player ${playerId} to position (${destination.row},${destination.col})`);

        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return false;
        }

        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) {
            return false;
        }

        const otherPlayers = session.participants.filter((p) => p.id !== playerId && !p.hasAbandoned);

        const terrainContext = {
            terrain: session.worldMap.terrain,
            objects: session.worldMap.objects,
        };

        const teleportParams: TeleportValidationParams = {
            destination,
            terrainContext,
            otherPlayers,
        };

        if (!this.pathAnalyzer.isValidTeleportDestination(teleportParams)) {
            return false;
        }

        const teleportSuccess = this.playerManager.updatePosition(channelId, playerId, destination);

        if (!teleportSuccess) {
            this.logger.error(`Failed to update position for player ${playerId} during teleport`);
            return false;
        }

        this.logger.log(`Successfully teleported player ${playerId} to (${destination.row},${destination.col})`);
        return true;
    }

    validateAndCalculateMovementPath(channelId: string, playerId: string, destination: GridCoordinate): MovementPathValidationResult {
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

        const destinationParams: DestinationValidationParams = {
            destination,
            validDestinations,
        };

        if (!this.pathAnalyzer.isValidDestination(destinationParams)) {
            return { valid: false };
        }

        const otherPlayers = session.participants.filter((p) => p.id !== playerId && !p.hasAbandoned);

        const mapContext = {
            terrain: session.worldMap.terrain,
            objects: session.worldMap.objects,
        };

        const pathParams: PathFindParams = {
            mapContext,
            start: player.position,
            end: destination,
            avoidPlayers: otherPlayers,
        };

        const pathResult = this.movementCalculator.findPath(pathParams);
        const availableMovementPoints = player.attributes[Attribute.Speed];

        const pathValidationParams: PathValidationParams = {
            path: pathResult.path,
            availablePoints: availableMovementPoints,
            pathCost: pathResult.cost,
        };

        if (!this.pathAnalyzer.isPathValid(pathValidationParams)) {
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

    updateMovementPoints(channelId: string, playerId: string, newPoints: number): boolean {
        return this.playerManager.updateMovementPoints(channelId, playerId, newPoints);
    }

    calculatePossibleMoves(session: LiveSession, playerId: string): GridCoordinate[] {
        const player = session.participants.find((p) => p.id === playerId);

        if (!player) {
            return [];
        }

        const otherPlayers = session.participants.filter((p) => p.id !== playerId && !p.hasAbandoned);

        const movementOptions: MovementOptions = {
            maxPoints: player.attributes[Attribute.Speed],
            avoidPlayers: otherPlayers,
        };

        const mapContext = {
            terrain: session.worldMap.terrain,
            objects: session.worldMap.objects,
        };

        const calculationParams: MovementCalculationParams = {
            mapContext,
            startPosition: player.position,
            movementOptions,
        };

        const possibleMoves = this.movementCalculator.calculatePossibleMoves(calculationParams);
        return possibleMoves;
    }
}
