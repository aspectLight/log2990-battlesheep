import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { MovementAnimationService } from '@app/modules/live-session/services/movement-animation.service';
import { PlayerMovementCoreService } from '@app/modules/live-session/services/player-movement-core.service';
import { PlayerAttributeUpdatedEventDto } from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Injectable, Logger } from '@nestjs/common';

/**
 * This service acts as a facade for player movement operations.
 * It coordinates between core movement logic, animations, and event broadcasting.
 */
@Injectable()
export class PlayerMovementFacadeService {
    private readonly logger = new Logger(PlayerMovementFacadeService.name);

    constructor(
        private readonly movementCore: PlayerMovementCoreService,
        private readonly movementAnimation: MovementAnimationService,
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    /**
     * Handles the transition of a player's turn by calculating their possible moves.
     */
    handlePlayerTurnTransition(
        channelId: string,
        playerId: string,
    ): {
        success: boolean;
        possibleMoves: GridCoordinate[];
        attributeUpdates: PlayerAttributeUpdatedEventDto[];
    } {
        return this.movementCore.handlePlayerTurnTransition(channelId, playerId);
    }

    /**
     * Calculates possible moves for a player.
     */
    calculatePossibleMovesForPlayer(channelId: string, playerId: string): GridCoordinate[] {
        return this.movementCore.calculatePossibleMovesForPlayer(channelId, playerId);
    }

    /**
     * Handles respawning a player after combat.
     */
    handleCombatRespawn(channelId: string, playerId: string, allPlayers: SessionParticipant[]): { success: boolean; newPosition?: GridCoordinate } {
        this.logger.log(`Handling combat respawn for player ${playerId} in channel ${channelId}`);

        // Cancel any existing movement
        this.movementAnimation.cancelExistingMovement(channelId, playerId);

        // Find a respawn position
        const respawnPosition = this.movementCore.findRespawnPosition(channelId, playerId, allPlayers);
        if (!respawnPosition.success) {
            return { success: false };
        }

        const newPosition = respawnPosition.newPosition;

        // Update player position
        const updated = this.movementCore.updatePlayerPosition(channelId, playerId, newPosition);
        if (!updated) {
            this.logger.warn(`Failed to update player ${playerId} position`);
            return { success: false };
        }

        // Emit position update event
        this.movementAnimation.emitPositionUpdated(channelId, playerId, newPosition, PositionUpdateType.CombatRespawn);

        // Calculate possible moves from the new position
        const possibleMoves = this.calculatePossibleMovesForPlayer(channelId, playerId);

        // Emit movement completed event
        this.movementAnimation.emitMovementCompleted(channelId, playerId, newPosition, possibleMoves);

        this.logger.log(`Player ${playerId} respawned at position (${newPosition.row},${newPosition.col})`);

        return { success: true, newPosition };
    }

    /**
     * Moves a player to a destination.
     * In normal mode, this validates and follows a path.
     * In debug mode, this teleports directly to the destination.
     */
    movePlayer(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        try {
            this.logger.log(`Processing movement request for player ${playerId} to position (${destination.row},${destination.col})`);

            // Cancel any existing movement animation
            this.movementAnimation.cancelExistingMovement(channelId, playerId);

            // Get session
            const session = this.sessionOrchestrator.getSession(channelId);
            if (!session) {
                this.logger.warn(`Session ${channelId} not found`);
                return false;
            }

            // Check if debug mode is enabled
            const isDebugModeEnabled = session.state.debugModeEnabled || false;

            // Handle movement differently based on mode
            if (isDebugModeEnabled) {
                return this.teleportPlayer(channelId, playerId, destination, session);
            } else {
                return this.processRegularMovement(channelId, playerId, destination);
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error processing movement for player ${playerId}: ${errorMessage}`);
            return false;
        }
    }

    /**
     * Teleport a player directly to a position (debug mode)
     * Skips path validation, just checks if the destination is valid
     */
    private teleportPlayer(channelId: string, playerId: string, destination: GridCoordinate, session: LiveSession): boolean {
        // Check if destination is out of bounds
        const isOutOfBounds =
            destination.row < 0 ||
            destination.row >= session.worldMap.terrain.length ||
            destination.col < 0 ||
            destination.col >= session.worldMap.terrain[0].length;

        if (isOutOfBounds) {
            this.logger.warn(`Invalid teleport destination: position (${destination.row},${destination.col}) is out of bounds`);
            return false;
        }

        // Check if destination is occupied by another player
        const isPositionOccupied = session.participants.some(
            (p) => p.id !== playerId && !p.hasAbandoned && p.position.row === destination.row && p.position.col === destination.col,
        );

        if (isPositionOccupied) {
            this.logger.warn(`Invalid teleport destination: position (${destination.row},${destination.col}) is occupied by another player`);
            return false;
        }

        const terrainTile = session.worldMap.terrain[destination.row][destination.col];
        if (terrainTile.type === TileType.Wall) {
            this.logger.warn(`Invalid teleport destination: position (${destination.row},${destination.col}) is a wall`);
            return false;
        }

        if (terrainTile.type === TileType.Door) {
            if (terrainTile.doorState === DoorState.Closed) {
                this.logger.warn(`Invalid teleport destination: position (${destination.row},${destination.col}) is a closed door`);
                return false;
            }
        }

        const blockingObjects = session.worldMap.objects.filter(
            (obj) =>
                obj.position.row === destination.row &&
                obj.position.col === destination.col &&
                (obj.type === ItemType.Trap || obj.type === ItemType.Gate),
        );

        if (blockingObjects.length > 0) {
            this.logger.warn(`Invalid teleport destination: position (${destination.row},${destination.col}) has blocking objects`);
            return false;
        }

        const updated = this.movementCore.updatePlayerPosition(channelId, playerId, destination);
        if (!updated) {
            this.logger.error(`Failed to teleport player ${playerId}`);
            return false;
        }

        // Emit position updated event
        const positionEvent: PlayerPositionUpdatedEvent = {
            type: PlayerEventType.PositionUpdated,
            channelId,
            playerId,
            positionUpdate: destination,
            updateType: PositionUpdateType.Movement,
        };
        this.eventBus.emit(PlayerEventType.PositionUpdated, positionEvent);

        // Calculate possible moves
        const possibleMoves = this.calculatePossibleMovesForPlayer(channelId, playerId);

        // Emit movement completed event
        const completedEvent: MovementCompletedEvent = {
            type: PlayerEventType.MovementCompleted,
            channelId,
            playerId,
            finalPosition: destination,
            possiblePositions: possibleMoves,
        };
        this.eventBus.emit(PlayerEventType.MovementCompleted, completedEvent);

        this.logger.log(`Player ${playerId} teleported to position (${destination.row},${destination.col}) in debug mode`);
        return true;
    }

    /**
     * Process regular movement with path validation and movement points
     */
    private processRegularMovement(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        // Validate and calculate movement path
        const pathResult = this.movementCore.validateAndCalculateMovementPath(channelId, playerId, destination);

        // Check if path is valid
        if (!pathResult.valid) {
            this.logger.warn(`Invalid movement path for player ${playerId} to destination (${destination.row},${destination.col})`);
            return false;
        }

        // Check if path exists
        if (!pathResult.path || pathResult.path.length === 0) {
            this.logger.warn(`No valid path found for player ${playerId} to destination (${destination.row},${destination.col})`);
            return false;
        }

        // Check if movement points calculation succeeded
        if (pathResult.newMovementPoints === undefined) {
            this.logger.warn(`Movement points calculation failed for player ${playerId}`);
            return false;
        }

        // Update movement points
        const pointsUpdated = this.movementCore.updateMovementPoints(channelId, playerId, pathResult.newMovementPoints);
        if (!pointsUpdated) {
            this.logger.error(`Failed to update movement points for player ${playerId}`);
            return false;
        }

        this.logger.log(`Deducted ${pathResult.cost} movement points from player ${playerId}`);

        // Emit attribute updated event
        this.eventBus.emit(PlayerEventType.AttributeUpdated, {
            channelId,
            playerId,
            attributeType: Attribute.Speed,
            newValue: pathResult.newMovementPoints,
        });

        // Start movement animation
        this.movementAnimation.startMovementAnimation(channelId, playerId, pathResult.path, () =>
            this.calculatePossibleMovesForPlayer(channelId, playerId),
        );

        return true;
    }
}
