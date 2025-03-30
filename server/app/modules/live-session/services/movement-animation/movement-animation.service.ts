import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class MovementAnimationService {
    private readonly logger = new Logger(MovementAnimationService.name);
    private readonly movementDelayMs = 150;
    private readonly playerMoveTimers = new Map<string, NodeJS.Timeout>();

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
            this.logger.log(`Cancelled existing movement for player ${playerId}`);
        }
    }

    startMovementAnimation(channelId: string, playerId: string, path: GridCoordinate[]): void {
        this.processMovementStep(channelId, playerId, path, 1);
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
        this.logger.log(`Emitted movement completed event for player ${playerId} in channel ${channelId}`);
    }

    private processMovementStep(channelId: string, playerId: string, path: GridCoordinate[], currentIndex: number): void {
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

        if (currentIndex === path.length - 1) {
            this.logger.log(`Player ${playerId} completed movement to ${JSON.stringify(nextPosition)}`);
            this.emitMovementCompleted(channelId, playerId, nextPosition);
            return;
        }

        const timerKey = `${channelId}-${playerId}`;
        const timer = setTimeout(() => this.processMovementStep(channelId, playerId, path, currentIndex + 1), this.movementDelayMs);
        this.playerMoveTimers.set(timerKey, timer);
    }
}
