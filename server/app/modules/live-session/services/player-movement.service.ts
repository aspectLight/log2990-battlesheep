import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/payloads/player.event-payload';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/types/player.event-type';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { MovementCalculationService } from '@app/modules/live-session/services/movement-calculation.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger } from '@nestjs/common';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

/**
 * Service responsible for calculating player movement options and handling movement
 */
@Injectable()
export class PlayerMovementService {
    private readonly logger = new Logger(PlayerMovementService.name);
    private readonly movementDelayMs = 150;
    private readonly playerMoveTimers = new Map<string, NodeJS.Timeout>();

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly playerManager: PlayerManager,
        private readonly eventBus: EventBusService,
        private readonly movementCalculator: MovementCalculationService,
    ) {}

    /**
     * Calculate possible moves for a specific player
     *
     * @param channelId ID of the session channel
     * @param playerId ID of the player to calculate moves for
     * @returns Array of possible positions the player can move to
     */
    calculatePossibleMovesForPlayer(channelId: string, playerId: string): GridCoordinate[] {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot calculate possible moves: Session ${channelId} not found`);
            return [];
        }

        return this.calculatePossibleMoves(session, playerId);
    }

    /**
     * Handles respawn after combat, finding a valid position near spawn point
     * @param channelId The session channel ID
     * @param playerId The player ID
     * @param allPlayers All players in the session (for position validation)
     * @returns The new position and whether the update was successful
     */
    handleCombatRespawn(channelId: string, playerId: string, allPlayers: SessionParticipant[]): { success: boolean; newPosition?: GridCoordinate } {
        this.logger.log(`Handling combat respawn for player ${playerId} in channel ${channelId}`);

        const player = allPlayers.find((p) => p.id === playerId);
        if (!player) {
            this.logger.warn(`Player ${playerId} not found for combat respawn`);
            return { success: false };
        }

        const newPosition = this.movementCalculator.findValidRespawnPosition(player.spawnPoint, allPlayers);

        const updated = this.playerManager.updatePosition(channelId, playerId, newPosition);

        if (!updated) {
            this.logger.warn(`Failed to update player ${playerId} position`);
            return { success: false };
        }

        this.emitPositionUpdated(channelId, playerId, newPosition, PositionUpdateType.CombatRespawn);

        return { success: true, newPosition };
    }

    /**
     * Move a player to a new position with animations
     *
     * @param channelId ID of the session channel
     * @param playerId ID of the player to move
     * @param destination Target position
     * @returns true if movement was successful, false otherwise
     */
    movePlayer(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        this.cancelExistingMovement(channelId, playerId);

        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Session ${channelId} not found`);
            return false;
        }

        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) {
            this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
            return false;
        }

        const validDestinations = this.calculatePossibleMoves(session, playerId);
        const isValidDestination = validDestinations.some((pos) => pos.row === destination.row && pos.col === destination.col);

        if (!isValidDestination) {
            this.logger.warn(`Invalid destination for player ${playerId}: ${JSON.stringify(destination)}`);
            return false;
        }

        const path = this.movementCalculator.findShortestPath(session.worldMap.terrain, session.worldMap.objects, player.position, destination);

        if (path.length === 0) {
            this.logger.warn(`No path found for player ${playerId} to ${JSON.stringify(destination)}`);
            return false;
        }

        let totalCost = 0;
        for (let i = 1; i < path.length; i++) {
            const position = path[i];
            const cost = this.movementCalculator.calculateMovementCost(position, session.worldMap.terrain);
            totalCost += cost;
        }

        if (totalCost > player.attributes[Attribute.Speed]) {
            this.logger.warn(`Not enough movement points for player ${playerId}`);
            return false;
        }

        const newMovementPoints = player.attributes[Attribute.Speed] - totalCost;
        const pointsUpdated = this.playerManager.updateMovementPoints(channelId, playerId, newMovementPoints);

        if (!pointsUpdated) {
            this.logger.error(`Failed to update movement points for player ${playerId}`);
            return false;
        }

        this.logger.log(`Deducted ${totalCost} movement points from player ${playerId}`);

        this.eventBus.emit(PlayerEventType.AttributeUpdated, {
            channelId,
            playerId,
            attributeType: Attribute.Speed,
            newValue: newMovementPoints,
        });

        this.startMovementAnimation(channelId, playerId, path);

        return true;
    }

    /**
     * Calculate all possible positions a player can move to based on their movement points
     * This calculation is independent of when the movement points are deducted
     *
     * @param session The current game session
     * @param playerId ID of the player to calculate moves for
     * @returns Array of reachable positions
     */
    calculatePossibleMoves(session: LiveSession, playerId: string): GridCoordinate[] {
        const player = session.participants.find((p) => p.id === playerId);

        if (!player) {
            return [];
        }

        const possibleMoves = this.movementCalculator.calculatePossibleMoves(
            session.worldMap.terrain,
            session.worldMap.objects,
            player.position,
            player.attributes[Attribute.Speed],
        );

        return possibleMoves.filter((position) => {
            // Player's current position is not a valid move destination
            if (position.row === player.position.row && position.col === player.position.col) {
                return false;
            }

            // Check if any other player occupies this position
            const isOccupied = session.participants.some(
                (otherPlayer) =>
                    otherPlayer.id !== playerId &&
                    !otherPlayer.hasAbandoned &&
                    otherPlayer.position.row === position.row &&
                    otherPlayer.position.col === position.col,
            );

            return !isOccupied;
        });
    }

    /**
     * Cancel any existing movement for a player
     */
    private cancelExistingMovement(channelId: string, playerId: string): void {
        const timerKey = `${channelId}-${playerId}`;
        const existingTimer = this.playerMoveTimers.get(timerKey);

        if (existingTimer) {
            clearTimeout(existingTimer);
            this.playerMoveTimers.delete(timerKey);
            this.logger.log(`Cancelled existing movement for player ${playerId}`);
        }
    }

    /**
     * Start the movement animation for a player, updating position incrementally
     * @param channelId The channel ID
     * @param playerId The player ID
     * @param path The path of positions to follow
     * @param remainingMovementPoints The movement points remaining after movement
     */
    private startMovementAnimation(channelId: string, playerId: string, path: GridCoordinate[]): void {
        if (path.length <= 1) {
            return;
        }

        let currentIndex = 1;

        const moveToNextPosition = () => {
            if (currentIndex >= path.length) {
                this.logger.log(`Player ${playerId} completed movement to ${JSON.stringify(path[path.length - 1])}`);
                return;
            }

            const nextPosition = path[currentIndex];
            const updated = this.playerManager.updatePosition(channelId, playerId, nextPosition);

            if (!updated) {
                this.logger.error(`Failed to update position for player ${playerId}`);
                return;
            }

            this.emitPositionUpdated(channelId, playerId, nextPosition, PositionUpdateType.Movement);
            this.logger.log(`Player ${playerId} moved to intermediate position ${JSON.stringify(nextPosition)}`);

            currentIndex++;

            if (currentIndex < path.length) {
                const timerKey = `${channelId}-${playerId}`;
                const timer = setTimeout(moveToNextPosition, this.movementDelayMs);
                this.playerMoveTimers.set(timerKey, timer);
            } else {
                this.logger.log(`Player ${playerId} completed movement to ${JSON.stringify(path[path.length - 1])}`);

                this.emitMovementCompleted(channelId, playerId, path[path.length - 1]);
            }
        };

        moveToNextPosition();
    }

    /**
     * Emits a player position updated event
     * @param channelId The channel ID
     * @param playerId The player ID
     * @param newPosition The new position
     * @param updateType The type of position update
     */
    private emitPositionUpdated(channelId: string, playerId: string, newPosition: GridCoordinate, updateType: PositionUpdateType): void {
        const event: PlayerPositionUpdatedEvent = {
            type: PlayerEventType.PositionUpdated,
            channelId,
            playerId,
            positionUpdate: newPosition,
            updateType,
        };

        this.eventBus.emit(PlayerEventType.PositionUpdated, event);
        this.logger.log(`Emitted player position updated event for player ${playerId} in channel ${channelId}`);
    }

    /**
     * Emits a movement completed event
     * @param channelId The channel ID
     * @param playerId The player ID
     * @param finalPosition The final position after movement
     * @param remainingMovementPoints The remaining movement points after movement
     */
    private emitMovementCompleted(channelId: string, playerId: string, finalPosition: GridCoordinate): void {
        const event: MovementCompletedEvent = {
            type: PlayerEventType.MovementCompleted,
            channelId,
            playerId,
            finalPosition,
        };

        this.eventBus.emit(PlayerEventType.MovementCompleted, event);
        this.logger.log(`Emitted movement completed event for player ${playerId} in channel ${channelId}`);
    }
}
