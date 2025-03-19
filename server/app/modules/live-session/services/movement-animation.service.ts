import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager.service';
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

    startMovementAnimation(channelId: string, playerId: string, path: GridCoordinate[], getPossibleMovesCallback: () => GridCoordinate[]): void {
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

                const finalPosition = path[path.length - 1];
                const possibleMoves = getPossibleMovesCallback();
                this.emitMovementCompleted(channelId, playerId, finalPosition, possibleMoves);
            }
        };

        moveToNextPosition();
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
        this.logger.log(`Emitted player position updated event for player ${playerId} in channel ${channelId}`);
    }

    emitMovementCompleted(channelId: string, playerId: string, finalPosition: GridCoordinate, possiblePositions: GridCoordinate[]): void {
        const event: MovementCompletedEvent = {
            type: PlayerEventType.MovementCompleted,
            channelId,
            playerId,
            finalPosition,
            possiblePositions,
        };

        this.eventBus.emit(PlayerEventType.MovementCompleted, event);
        this.logger.log(`Emitted movement completed event for player ${playerId} in channel ${channelId}`);
    }
}
