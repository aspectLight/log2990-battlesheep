import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { GridPositionService } from '@app/modules/live-session/services/grid-position/grid-position.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { MovementAnimationService } from '@app/modules/live-session/services/movement-animation/movement-animation.service';
import { PlayerMovementCoreService } from '@app/modules/live-session/services/player-movement-core/player-movement-core.service';
import { tryCatchSync } from '@app/modules/live-session/utils/async-utils';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class PlayerMovementFacadeService {
    @Inject(PlayerMovementCoreService)
    private readonly movementCore: PlayerMovementCoreService;

    @Inject(MovementAnimationService)
    private readonly movementAnimation: MovementAnimationService;

    @Inject(EventBusService)
    private readonly eventBus: EventBusService;

    @Inject(GridPositionService)
    private readonly gridPosition: GridPositionService;

    @Inject(LiveSessionOrchestrator)
    private readonly sessionOrchestrator: LiveSessionOrchestrator;

    movePlayer(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        if (this.movementAnimation.isPlayerMoving(channelId, playerId)) {
            this.movementAnimation.cancelExistingMovement(channelId, playerId);

            const session = this.sessionOrchestrator.getSession(channelId);
            if (session) {
                const player = session.participants.find((p) => p.id === playerId);
                if (player) {
                    this.emitMovementCompletedEvent(channelId, playerId, player.position);
                }
            }
        }

        const result = tryCatchSync(() => this.executeMovePlayer(channelId, playerId, destination));

        return result.error ? false : result.data;
    }

    private executeMovePlayer(channelId: string, playerId: string, destination: GridCoordinate): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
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
            return true;
        } else {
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

        const stepCosts = this.calculateStepCosts(channelId, pathResult.path, playerId);
        if (!stepCosts || stepCosts.length === 0) {
            return false;
        }
        const currentSpeed = pathResult.newMovementPoints + pathResult.cost;
        this.movementAnimation.startMovementAnimation(channelId, playerId, pathResult.path, stepCosts, currentSpeed);

        return true;
    }

    private calculateStepCosts(channelId: string, path: GridCoordinate[], playerId: string): number[] {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return [];
        }

        const player = session.participants.find((p) => p.id === playerId);
        if (!player) {
            return [];
        }

        const stepCosts: number[] = [];

        for (let i = 1; i < path.length; i++) {
            const position = path[i];
            const tile = this.gridPosition.getTileAt(position, session.worldMap.terrain);
            const cost = this.gridPosition.getTileCost(tile, player);
            stepCosts.push(cost);
        }

        return stepCosts;
    }
}
