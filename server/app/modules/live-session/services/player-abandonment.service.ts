import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { GameStateManager } from '@app/modules/live-session/services/game-state-manager.service';
import { BoardChangeOperation, WorldGridEventType } from '@common/dtos/board-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { Injectable, Logger } from '@nestjs/common';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
import { PlayerManager } from './player-manager.service';

@Injectable()
export class PlayerAbandonmentService {
    private readonly logger = new Logger(PlayerAbandonmentService.name);

    constructor(
        private readonly playerManager: PlayerManager,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
        private readonly gameStateManager: GameStateManager,
    ) {}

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

    isPlayerAbandoned(channelId: string, playerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return false;

        const player = session.participants.find((p) => p.id === playerId);
        return player ? player.hasAbandoned : false;
    }

    getAbandonedPlayer(channelId: string, playerId: string): SessionParticipant | null {
        const player = this.playerManager.getPlayer(channelId, playerId);
        return player?.hasAbandoned ? player : null;
    }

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
