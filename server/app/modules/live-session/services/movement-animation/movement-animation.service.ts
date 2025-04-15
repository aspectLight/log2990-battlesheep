import { MOVEMENT_DELAY_MS } from '@app/modules/live-session/constants/movement.constants';
import {
    MovementCompletedEvent,
    PlayerAttributesUpdatedEvent,
    PlayerInventoryFullEvent,
    PlayerItemPickupEvent,
    PlayerPositionUpdatedEvent,
} from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { MovementStepExecutionParams, PathStepCosts } from '@app/modules/live-session/interfaces/movement.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, OnModuleInit } from '@nestjs/common';

@Injectable()
export class MovementAnimationService implements OnModuleInit {
    private readonly playerMoveTimers = new Map<string, NodeJS.Timeout>();
    private readonly playerPathCostsMap = new Map<string, PathStepCosts>();
    private readonly subscriberId = 'movement-animation-service';

    constructor(
        private readonly playerManager: PlayerManager,
        private readonly eventBus: EventBusService,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    isPlayerMoving(channelId: string, playerId: string): boolean {
        const timerKey = `${channelId}-${playerId}`;
        const hasTimer = this.playerMoveTimers.has(timerKey);
        const hasPathCosts = this.playerPathCostsMap.has(timerKey);

        if (hasTimer === hasPathCosts) {
            return hasTimer;
        }

        if (!hasTimer && hasPathCosts) {
            this.playerPathCostsMap.delete(timerKey);
            return false;
        }

        const timer = this.playerMoveTimers.get(timerKey);
        if (timer) {
            clearTimeout(timer);
        }
        this.playerMoveTimers.delete(timerKey);
        return false;
    }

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
        const hasValidPath = path && path.length >= 2;
        const hasValidStepCosts = stepCosts && stepCosts.length > 0;

        if (!hasValidPath || !hasValidStepCosts) {
            return;
        }

        if (stepCosts.length !== path.length - 1) {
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

    private setupEventListeners(): void {
        this.eventBus.on(
            PlayerEventType.ItemPickup,
            (event: PlayerItemPickupEvent) => {
                this.handleItemPickup(event);
            },
            this.subscriberId,
        );

        this.eventBus.on(
            PlayerEventType.InventoryFull,
            (event: PlayerInventoryFullEvent) => {
                this.handleItemPickup(event);
            },
            this.subscriberId,
        );
    }

    private handleItemPickup(event: PlayerItemPickupEvent | PlayerInventoryFullEvent): void {
        const { channelId, playerId } = event;

        if (this.isPlayerMoving(channelId, playerId)) {
            this.cancelExistingMovement(channelId, playerId);

            const player = this.playerManager.getPlayer(channelId, playerId);
            if (player) {
                this.emitMovementCompleted(channelId, playerId, player.position);
            }
        }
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
            this.playerMoveTimers.delete(timerKey);
            this.playerPathCostsMap.delete(timerKey);
            return;
        }

        this.emitPositionUpdated(channelId, playerId, nextPosition, PositionUpdateType.Movement);
        const stepCost = stepCosts[currentIndex - 1];
        const newSpeed = Math.max(0, currentSpeed - stepCost);

        this.emitSpeedUpdated(channelId, playerId, newSpeed);

        if (currentIndex === path.length - 1) {
            this.emitMovementCompleted(channelId, playerId, nextPosition);

            this.playerPathCostsMap.delete(timerKey);
            this.playerMoveTimers.delete(timerKey);
            return;
        }

        const timer = setTimeout(() => this.processMovementStep(channelId, playerId, currentIndex + 1, newSpeed), MOVEMENT_DELAY_MS);
        this.playerMoveTimers.set(timerKey, timer);
    }
}
