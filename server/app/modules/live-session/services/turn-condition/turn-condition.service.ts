import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';
import { PlayerAbandonedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerAbandonmentType, PlayerEventType, PositionUpdateType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { TurnTransitionService } from '@app/modules/live-session/services/turn-transition/turn-transition.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

@Injectable()
export class TurnConditionService implements OnModuleInit {
    private readonly logger = new Logger(TurnConditionService.name);
    private readonly transitionThresholdSec = TIMER_CONSTANTS.transitionThresholdSec;
    private readonly proximityThreshold = 1;

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
        private readonly playerManager: PlayerManager,
        private readonly turnTransition: TurnTransitionService,
    ) {}

    onModuleInit(): void {
        this.setupTimerExpirationHandler();
        this.setupPlayerAbandonmentHandler();
        this.setupPlayerPositionHandler();
        this.setupPlayerAttributeHandler();
    }

    handleForwardTurn(channelId: string, playerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot forward turn: session ${channelId} not found`);
            return false;
        }

        if (session.state.currentTurnPlayerId !== playerId) {
            this.logger.warn(`Cannot forward turn: player ${playerId} is not the current turn player`);
            return false;
        }

        this.eventBus.emit(TimerEventType.InternalTimerReset, {
            channelId,
            newTime: this.transitionThresholdSec,
        });

        this.logger.log(`Player ${playerId} forwarded their turn in session ${channelId}`);
        return true;
    }

    checkAutoEndTurn(channelId: string, playerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return;
        }

        if (session.state.currentTurnPlayerId !== playerId) {
            return;
        }

        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) {
            return;
        }

        const hasNoSpeed = player.attributes[Attribute.Speed] <= 0;
        const hasNoActions = player.actionsPerRound <= 0;
        const hasPlayersAround = this.hasPlayersAround(session, playerId);

        const cannotDoAnything = hasNoSpeed && (hasNoActions || !hasPlayersAround);

        if (cannotDoAnything) {
            this.handleForwardTurn(channelId, playerId);
        }
    }

    hasPlayersAround(session: LiveSession, playerId: string): boolean {
        const currentPlayer = session.participants.find((p) => p.id === playerId);
        if (!currentPlayer) return false;

        const position = currentPlayer.position;
        this.logger.debug(`Checking for players around ${playerId} at position (${position.row}, ${position.col})`);

        const nearbyPlayers = session.participants.filter((other) => {
            if (other.id === playerId || other.hasAbandoned) return false;

            const distance = this.calculateDistance(currentPlayer.position, other.position);
            const isNearby = distance <= this.proximityThreshold;

            return isNearby;
        });

        const hasNearbyPlayers = nearbyPlayers.length > 0;
        this.logger.debug(`Player ${playerId} has ${nearbyPlayers.length} nearby players`);

        return hasNearbyPlayers;
    }

    private calculateDistance(posA: GridCoordinate, posB: GridCoordinate): number {
        const distance = Math.max(Math.abs(posA.row - posB.row), Math.abs(posA.col - posB.col));
        return distance;
    }

    private setupTimerExpirationHandler(): void {
        this.eventBus.on(TimerEventType.TimerExpired, (event) => this.handleTimerExpiration(event.channelId));
    }

    private handleTimerExpiration(channelId: string): void {
        this.logger.log(`Received timer expiration event for channel: ${channelId}`);
        this.turnTransition.advanceToNextPlayer(channelId);
    }

    private setupPlayerAbandonmentHandler(): void {
        this.eventBus.on(PlayerAbandonmentType.PlayerAbandoned, (event: PlayerAbandonedEvent) => {
            this.logger.log(`Player abandonment detected: ${event.playerId} in session ${event.channelId}`);

            if (event.isCurrentTurnPlayer) {
                this.handleCurrentPlayerAbandonment(event);
            }

            this.handleNextPlayerAbandonment(event.channelId, event.playerId);
        });
    }

    private setupPlayerPositionHandler(): void {
        this.eventBus.on(PlayerEventType.PositionUpdated, (event: PlayerPositionUpdatedEvent) => {
            this.checkAutoEndTurn(event.channelId, event.playerId);
        });
    }

    private setupPlayerAttributeHandler(): void {
        this.eventBus.on(PlayerEventType.PositionUpdated, (event: PlayerPositionUpdatedEvent) => {
            if (event.updateType === PositionUpdateType.Movement) {
                this.checkAutoEndTurn(event.channelId, event.playerId);
            }
        });
    }

    private handleCurrentPlayerAbandonment(event: PlayerAbandonedEvent): void {
        this.logger.log(`Received abandonment event for current turn player in channel: ${event.channelId}`);
        const session = this.sessionOrchestrator.getSession(event.channelId);
        if (!session) return;
        this.adjustTimerForAbandonedPlayer(event.channelId, session.state.turnTimeRemaining);
    }

    private handleNextPlayerAbandonment(channelId: string, playerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        if (session.state.nextPlayerId === playerId) {
            this.logger.log(`Next player ${playerId} abandoned the game. Recalculating next player.`);
            this.turnTransition.updateNextPlayer(channelId);
        }
    }

    private adjustTimerForAbandonedPlayer(channelId: string, currentTime: number): void {
        if (currentTime > this.transitionThresholdSec) {
            this.logger.log(`Forwarding timer to ${this.transitionThresholdSec}s due to player abandonment`);
            this.eventBus.emit(TimerEventType.InternalTimerReset, {
                channelId,
                newTime: this.transitionThresholdSec,
            });
        }
    }
}
