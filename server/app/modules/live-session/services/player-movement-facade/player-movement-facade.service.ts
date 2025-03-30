import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { MovementAnimationService } from '@app/modules/live-session/services/movement-animation/movement-animation.service';
import { PlayerMovementCoreService } from '@app/modules/live-session/services/player-movement-core/player-movement-core.service';
import { tryCatchSync } from '@app/modules/live-session/utils/async-utils';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class PlayerMovementFacadeService {
    private readonly logger = new Logger(PlayerMovementFacadeService.name);

    constructor(
        private readonly movementCore: PlayerMovementCoreService,
        private readonly movementAnimation: MovementAnimationService,
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    movePlayer(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        const result = tryCatchSync(() => this.executeMovePlayer(channelId, playerId, destination));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    private executeMovePlayer(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        this.movementAnimation.cancelExistingMovement(channelId, playerId);

        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Session ${channelId} not found`);
            return false;
        }

        const isDebugModeEnabled = session.state.debugModeEnabled || false;

        if (isDebugModeEnabled) {
            return this.handleDebugModeTeleport(channelId, playerId, destination);
        }

        return this.processRegularMovement(channelId, playerId, destination);
    }

    private handleDebugModeTeleport(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        const teleportSuccess = this.movementCore.teleportPlayer(channelId, playerId, destination);

        if (teleportSuccess) {
            this.emitPositionUpdateEvent(channelId, playerId, destination);
            this.emitMovementCompletedEvent(channelId, playerId, destination);

            this.logger.log(`Player ${playerId} teleported to position (${destination.row},${destination.col}) in debug mode`);
            return true;
        } else {
            this.logger.warn(`Teleport failed for player ${playerId}`);
            return false;
        }
    }

    private emitPositionUpdateEvent(channelId: string, playerId: string, position: GridCoordinate): void {
        const positionEvent: PlayerPositionUpdatedEvent = {
            type: PlayerEventType.PositionUpdated,
            channelId,
            playerId,
            positionUpdate: position,
            updateType: PositionUpdateType.Movement,
        };
        this.eventBus.emit(PlayerEventType.PositionUpdated, positionEvent);
    }

    private emitMovementCompletedEvent(channelId: string, playerId: string, position: GridCoordinate): void {
        const completedEvent: MovementCompletedEvent = {
            type: PlayerEventType.MovementCompleted,
            channelId,
            playerId,
            finalPosition: position,
        };
        this.eventBus.emit(PlayerEventType.MovementCompleted, completedEvent);
    }

    private processRegularMovement(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        const pathResult = this.movementCore.validateAndCalculateMovementPath(channelId, playerId, destination);

        if (!pathResult.valid) {
            return false;
        }

        if (!pathResult.path || pathResult.path.length === 0) {
            return false;
        }

        if (pathResult.newMovementPoints === undefined) {
            return false;
        }

        const pointsUpdated = this.movementCore.updateMovementPoints(channelId, playerId, pathResult.newMovementPoints);

        if (!pointsUpdated) {
            return false;
        }

        this.eventBus.emit(PlayerEventType.AttributeUpdated, {
            channelId,
            playerId,
            attributeType: Attribute.Speed,
            newValue: pathResult.newMovementPoints,
        });

        this.movementAnimation.startMovementAnimation(channelId, playerId, pathResult.path);

        return true;
    }
}
