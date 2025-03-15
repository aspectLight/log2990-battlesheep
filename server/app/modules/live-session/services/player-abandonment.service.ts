import { WorldGridEventType } from '@app/modules/live-session/events/types/board.event-type';
import { PlayerAbandonmentType } from '@app/modules/live-session/events/types/player.event-type';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { BoardChangeOperation } from '@common/dto/live-session/events/world-grid.event.dto';
import { ItemType } from '@common/enums/item.enum';
import { Injectable, Logger } from '@nestjs/common';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
import { PlayerManager } from './player-manager.service';

/**
 * Service responsible for handling player abandonment in game sessions
 * Manages the process of:
 * - Detecting and validating player abandonment requests
 * - Updating player state to reflect abandonment
 * - Broadcasting events to notify other systems of abandonment
 * - Managing turn transitions when the current player abandons
 */
@Injectable()
export class PlayerAbandonmentService {
    private readonly logger = new Logger(PlayerAbandonmentService.name);

    constructor(
        private readonly playerManager: PlayerManager,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
    ) {}

    /**
     * Handles player abandonment in a game session
     * @param channelId The channel ID of the session
     * @param playerId The ID of the player abandoning
     * @returns True if the player was marked as abandoned successfully, false otherwise
     */
    handlePlayerAbandonment(channelId: string, playerId: string): boolean {
        try {
            this.logger.log(`Handling abandonment for player ${playerId} in session ${channelId}`);

            const validationResult = this.validateSessionAndPlayer(channelId, playerId);
            if (!validationResult) {
                if (this.isPlayerAbandoned(channelId, playerId)) {
                    return true;
                }
                return false;
            }

            return this.processAbandonment(channelId, playerId);
        } catch (error) {
            this.logger.error(
                `Error handling abandonment for player ${playerId} in session ${channelId}: ${
                    error instanceof Error ? error.message : String(error)
                }`,
            );
            return false;
        }
    }

    /**
     * Checks if a player is already marked as abandoned
     * @param channelId The channel ID of the session
     * @param playerId The ID of the player to check
     * @returns True if the player is already marked as abandoned, false otherwise
     */
    isPlayerAbandoned(channelId: string, playerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return false;

        const player = session.participants.find((p) => p.id === playerId);
        return player ? player.hasAbandoned : false;
    }

    /**
     * Gets a player that has been marked as abandoned
     * @param channelId The channel ID of the session
     * @param playerId The ID of the player to retrieve
     * @returns The abandoned player if found, null otherwise
     */
    getAbandonedPlayer(channelId: string, playerId: string): SessionParticipant | null {
        const player = this.playerManager.getPlayer(channelId, playerId);
        return player?.hasAbandoned ? player : null;
    }

    /**
     * Validates that the session and player exist
     * @param channelId The channel ID of the session
     * @param playerId The ID of the player
     * @returns True if session and player exist and player is not already abandoned, false otherwise
     * @private
     */
    private validateSessionAndPlayer(channelId: string, playerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot handle abandonment: Session ${channelId} not found`);
            return false;
        }

        const player = session.participants.find((p) => p.id === playerId);
        if (!player) {
            this.logger.warn(`Cannot handle abandonment: Player ${playerId} not found in session ${channelId}`);
            return false;
        }

        if (player.hasAbandoned) {
            this.logger.warn(`Player ${playerId} is already marked as abandoned in session ${channelId}`);

            return false;
        }

        return true;
    }

    /**
     * Processes the abandonment after validation
     * @param channelId The channel ID of the session
     * @param playerId The ID of the player
     * @returns True if abandonment was processed successfully, false otherwise
     * @private
     */
    private processAbandonment(channelId: string, playerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return false;

        const isCurrentTurnPlayer = session.state.currentTurnPlayerId === playerId;
        const player = session.participants.find((p) => p.id === playerId);
        if (!player) return false;

        const updated = this.playerManager.markPlayerAbandoned(channelId, playerId);
        if (!updated) {
            this.logger.error(`Failed to mark player ${playerId} as abandoned in session ${channelId}`);
            return false;
        }

        this.eventBus.emit(PlayerAbandonmentType.PlayerAbandoned, {
            channelId,
            playerId,
            isCurrentTurnPlayer,
        });

        this.emitBoardChangeForPlayerAbandonment(channelId, player);

        this.logger.log(`Player ${playerId} has been marked as abandoned in session ${channelId}`);
        return true;
    }

    /**
     * Emits a board change event to remove the spawn point associated with an abandoned player
     * @param channelId The channel ID of the session
     * @param player The player that abandoned
     * @private
     */
    private emitBoardChangeForPlayerAbandonment(channelId: string, player: SessionParticipant): void {
        const boardChangeEvent = {
            channelId,
            operationType: BoardChangeOperation.Removed,
            targetElement: {
                position: {
                    row: player.position.row,
                    col: player.position.col,
                },
                itemType: ItemType.SpawnPoint,
            },
        };

        this.eventBus.emit(WorldGridEventType.BoardChanged, boardChangeEvent);
        this.logger.log(`Emitted board change event to remove spawn point for player ${player.id}`);
    }
}
