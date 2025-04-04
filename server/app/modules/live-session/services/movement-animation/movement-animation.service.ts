import { MovementCompletedEvent, PlayerAttributesUpdatedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { MovementStepExecutionParams, PathStepCosts } from '@app/modules/live-session/interfaces/movement.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable } from '@nestjs/common';

@Injectable()
export class MovementAnimationService {
    private readonly movementDelayMs = 150;
    private readonly playerMoveTimers = new Map<string, NodeJS.Timeout>();
    private readonly playerPathCostsMap = new Map<string, PathStepCosts>();

    constructor(
        private readonly playerManager: PlayerManager,
        private readonly eventBus: EventBusService,
    ) {}

    cancelExistingMovement(channelId: string, playerId: string): void {
        const timerKey = `${channelId}-${playerId}`;
        const existingTimer = this.playerMoveTimers.get(timerKey);

        if (existingTimer) {
            clearTimeout(existingTimer);
            this.playerMoveTimers.delete(timerKey);

            this.playerPathCostsMap.delete(timerKey);
        }
    }

    startMovementAnimation(channelId: string, playerId: string, path: GridCoordinate[], stepCosts: number[], initialSpeed: number): void {
        if (!path || path.length < 2 || !stepCosts || stepCosts.length !== path.length - 1) {
            return;
        }

        const timerKey = `${channelId}-${playerId}`;

        const totalCost = stepCosts.reduce((sum, cost) => sum + cost, 0);
        this.playerPathCostsMap.set(timerKey, {
            path,
            stepCosts,
            totalCost,
        });

        this.processMovementStep(channelId, playerId, 1, initialSpeed);
    }

    emitPositionUpdated(channelId: string, playerId: string, newPosition: GridCoordinate, updateType: PositionUpdateType): void {
        const event: PlayerPositionUpdatedEvent = {
            type: PlayerEventType.PositionUpdated,
            channelId,
            playerId,
            positionUpdate: newPosition,
            updateType,
        };

        this.eventBus.emit(PlayerEventType.PositionUpdated, event);
    }

    emitMovementCompleted(channelId: string, playerId: string, finalPosition: GridCoordinate): void {
        const event: MovementCompletedEvent = {
            type: PlayerEventType.MovementCompleted,
            channelId,
            playerId,
            finalPosition,
        };

        this.eventBus.emit(PlayerEventType.MovementCompleted, event);
    }

    emitSpeedUpdated(channelId: string, playerId: string, newSpeed: number): void {
        const event: PlayerAttributesUpdatedEvent = {
            type: PlayerEventType.AttributeUpdated,
            channelId,
            playerId,
            attributeType: Attribute.Speed,
            newValue: newSpeed,
        };

        this.eventBus.emit(PlayerEventType.AttributeUpdated, event);
        this.playerManager.updateMovementPoints(channelId, playerId, newSpeed);
    }

    private processMovementStep(channelId: string, playerId: string, currentIndex: number, currentSpeed: number): void {
        const timerKey = `${channelId}-${playerId}`;
        const pathData = this.playerPathCostsMap.get(timerKey);

        if (!pathData) {
            return;
        }

        const { path, stepCosts } = pathData;

        if (currentIndex >= path.length) {
            return;
        }

        const nextPosition = path[currentIndex];
        this.executeMovementStep({
            channelId,
            playerId,
            currentIndex,
            currentSpeed,
            timerKey,
            nextPosition,
            path,
            stepCosts,
        });
    }

    private executeMovementStep(params: MovementStepExecutionParams): void {
        const { channelId, playerId, currentIndex, currentSpeed, timerKey, nextPosition, path, stepCosts } = params;

        const updated = this.playerManager.updatePosition(channelId, playerId, nextPosition);
        if (!updated) {
            return;
        }

        this.emitPositionUpdated(channelId, playerId, nextPosition, PositionUpdateType.Movement);
        const stepCost = stepCosts[currentIndex - 1];
        const newSpeed = Math.max(0, currentSpeed - stepCost);

        this.emitSpeedUpdated(channelId, playerId, newSpeed);

        if (currentIndex === path.length - 1) {
            this.emitMovementCompleted(channelId, playerId, nextPosition);

            this.playerPathCostsMap.delete(timerKey);
            return;
        }

        const timer = setTimeout(() => this.processMovementStep(channelId, playerId, currentIndex + 1, newSpeed), this.movementDelayMs);
        this.playerMoveTimers.set(timerKey, timer);
    }
}
