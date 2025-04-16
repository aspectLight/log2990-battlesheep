import { MovementCalculationParams, PathFindParams } from '@app/modules/live-session/interfaces/game-mechanics.interfaces';
import {
    MovementPathValidationResult,
    PathCostValidationResult,
    PathResult,
} from '@app/modules/live-session/interfaces/path-coordination.interfaces';
import {
    DestinationValidationParams,
    MovementValidationResult,
    PathValidationParams,
    TeleportValidationParams,
} from '@app/modules/live-session/interfaces/validation-result.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { MovementCalculatorService } from '@app/modules/live-session/services/movement-calculator/movement-calculator.service';
import { PathAnalyzerService } from '@app/modules/live-session/services/path-analyzer/path-analyzer.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PlayerMovementCoreService {
    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly playerManager: PlayerManager,
        private readonly movementCalculator: MovementCalculatorService,
        private readonly pathAnalyzer: PathAnalyzerService,
    ) {}

    teleportPlayer(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        const validationResult = this.validateTeleportPreconditions(channelId, playerId);
        if (!validationResult.isValid) {
            return false;
        }

        const { session } = validationResult;
        const teleportParams = this.prepareTeleportParameters(session, playerId, destination);
        if (!this.isValidTeleportDestination(teleportParams)) {
            return false;
        }

        return this.executeTeleport(channelId, playerId, destination);
    }

    validateAndCalculateMovementPath(channelId: string, playerId: string, destination: GridCoordinate): MovementPathValidationResult {
        const validationResult = this.validateMovementPreconditions(channelId, playerId);
        if (!validationResult.isValid) {
            return { valid: false };
        }

        const { session, player } = validationResult;
        const isValidDestination = this.isValidDestination(session, playerId, destination);
        if (!isValidDestination) {
            return { valid: false };
        }

        const pathResult = this.findPathToDestination(session, player, playerId, destination);
        if (!pathResult || pathResult.path.length === 0) {
            return { valid: false };
        }

        const pathCostValidation = this.validatePathCost(player, pathResult);
        if (!pathCostValidation.valid) {
            return { valid: false };
        }

        return {
            valid: true,
            path: pathResult.path,
            cost: pathResult.cost,
            newMovementPoints: pathCostValidation.newMovementPoints,
        };
    }

    updateMovementPoints(channelId: string, playerId: string, newPoints: number): boolean {
        return this.playerManager.updateAttributes(channelId, playerId, { [Attribute.Speed]: newPoints });
    }

    calculatePossibleMoves(session: LiveSession, playerId: string): GridCoordinate[] {
        if (!session) {
            return [];
        }

        const player = this.playerManager.getPlayer(session.channelId, playerId);
        if (!player) {
            return [];
        }

        const movementOptions = {
            maxPoints: player.attributes[Attribute.Speed],
            avoidPlayers: session.participants.filter((p) => p.id !== playerId && !p.hasAbandoned),
        };

        if (movementOptions.maxPoints <= 0) {
            return [];
        }

        const mapContext = {
            terrain: session.worldMap.terrain,
            objects: session.worldMap.objects,
        };

        const calculationParams: MovementCalculationParams = {
            mapContext,
            startPosition: player.position,
            movementOptions,
            player,
        };

        const possibleMoves = this.movementCalculator.calculatePossibleMoves(calculationParams);
        return possibleMoves;
    }

    private validateMovementPreconditions(channelId: string, playerId: string): MovementValidationResult {
        return this.validateSessionAndPlayer(channelId, playerId);
    }

    private isValidDestination(session: LiveSession, playerId: string, destination: GridCoordinate): boolean {
        const player = this.playerManager.getPlayer(session.channelId, playerId);
        if (!player) {
            return false;
        }

        const validDestinations = this.calculatePossibleMoves(session, playerId);

        const destinationParams: DestinationValidationParams = {
            destination,
            validDestinations,
        };

        const isValid = this.pathAnalyzer.isValidDestination(destinationParams);

        return isValid;
    }

    private findPathToDestination(
        session: LiveSession,
        player: SessionParticipant,
        playerId: string,
        destination: GridCoordinate,
    ): PathResult | null {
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
            player,
        };

        return this.movementCalculator.findPath(pathParams);
    }

    private validatePathCost(player: SessionParticipant, pathResult: PathResult): PathCostValidationResult {
        const availableMovementPoints = player.attributes[Attribute.Speed];

        const pathValidationParams: PathValidationParams = {
            path: pathResult.path,
            availablePoints: availableMovementPoints,
            pathCost: pathResult.cost,
        };

        const newMovementPoints = availableMovementPoints - pathResult.cost;

        return this.pathAnalyzer.isPathValid(pathValidationParams) ? { valid: true, newMovementPoints } : { valid: false };
    }

    private validateTeleportPreconditions(channelId: string, playerId: string): MovementValidationResult {
        return this.validateSessionAndPlayer(channelId, playerId);
    }

    private validateSessionAndPlayer(channelId: string, playerId: string): MovementValidationResult {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return { isValid: false };
        }

        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) {
            return { isValid: false };
        }

        return { isValid: true, session, player };
    }

    private prepareTeleportParameters(session: LiveSession, playerId: string, destination: GridCoordinate): TeleportValidationParams {
        const otherPlayers = session.participants.filter((p) => p.id !== playerId && !p.hasAbandoned);

        const terrainContext = {
            terrain: session.worldMap.terrain,
            objects: session.worldMap.objects,
        };

        return {
            destination,
            terrainContext,
            otherPlayers,
        };
    }

    private isValidTeleportDestination(teleportParams: TeleportValidationParams): boolean {
        return this.pathAnalyzer.isValidTeleportDestination(teleportParams);
    }

    private executeTeleport(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        return this.playerManager.updatePosition(channelId, playerId, destination);
    }
}
