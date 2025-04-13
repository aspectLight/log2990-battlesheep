import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { tryCatchSync } from '@app/modules/live-session/utils/async-utils';
import { BoardChangeOperation, WorldGridEventType } from '@common/dtos/board-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class PlayerAbandonmentService {
    private readonly logger = new Logger(PlayerAbandonmentService.name);
    constructor(
        private readonly playerManager: PlayerManager,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
    ) {}

    handlePlayerAbandonment(channelId: string, playerId: string): boolean {
        const result = tryCatchSync(() => this.executePlayerAbandonment(channelId, playerId));

        if (result.error) {
            return false;
        }

        return result.data;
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

    private executePlayerAbandonment(channelId: string, playerId: string): boolean {
        const validationResult = this.validateSessionAndPlayer(channelId, playerId);
        this.logger.debug(`Validation result: ${validationResult}`);
        if (!validationResult) {
            this.logger.debug(`Player ${playerId} is not in session ${channelId}`);
            if (this.isPlayerAbandoned(channelId, playerId)) {
                this.logger.debug(`Player ${playerId} is already abandoned in session ${channelId}`);
                return true;
            }
            this.logger.debug(`Player ${playerId} is not abandoned in session ${channelId}`);
            return false;
        }

        this.logger.debug(`Processing abandonment for player ${playerId} in session ${channelId}`);
        return this.processAbandonment(channelId, playerId);
    }

    private validateSessionAndPlayer(channelId: string, playerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return false;
        }

        const player = session.participants.find((p) => p.id === playerId);
        if (!player) {
            return false;
        }

        if (player.hasAbandoned) {
            return false;
        }

        return true;
    }

    private processAbandonment(channelId: string, playerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        this.logger.debug(`Session: ${session}`);
        if (!session) {
            this.logger.debug(`Session not found for player ${playerId} in channel ${channelId}`);
            return false;
        }

        const isCurrentTurnPlayer = session.state.currentTurnPlayerId === playerId;
        const player = session.participants.find((p) => p.id === playerId);
        this.logger.debug(`Player: ${player}`);
        if (!player) {
            this.logger.debug(`Player not found for player ${playerId} in channel ${channelId}`);
            return false;
        }

        const updated = this.playerManager.markPlayerAbandoned(channelId, playerId);
        this.logger.debug(`Updated: ${updated}`);
        if (!updated) {
            return false;
        }

        this.eventBus.emit(PlayerAbandonmentType.PlayerAbandoned, {
            channelId,
            playerId,
            isCurrentTurnPlayer,
        });

        this.emitBoardChangeForPlayerAbandonment(channelId, player);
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
            playerId: player.id,
        };

        this.eventBus.emit(WorldGridEventType.BoardChanged, boardChangeEvent);
    }
}
