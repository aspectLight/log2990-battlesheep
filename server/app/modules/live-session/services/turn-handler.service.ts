import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';
import { PlayerAbandonedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import {
    GameTurnEventType,
    PlayerAbandonmentType,
    PlayerEventType,
    PositionUpdateType,
    TimerEventType,
} from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { EventBusService } from './event-bus.service';
import { GameStateManager } from './game-state-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
import { PlayerManager } from './player-manager.service';

@Injectable()
export class TurnHandlerService implements OnModuleInit {
    private readonly logger = new Logger(TurnHandlerService.name);
    private readonly transitionThresholdSec = TIMER_CONSTANTS.transitionThresholdSec;
    private readonly proximityThreshold = 1;
    private readonly defaultActionsPerRound = 1;

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly gameStateManager: GameStateManager,
        private readonly eventBus: EventBusService,
        private readonly playerManager: PlayerManager,
    ) {}

    onModuleInit(): void {
        this.setupTimerExpirationHandler();
        this.setupPlayerAbandonmentHandler();
        this.setupPlayerPositionHandler();
        this.setupPlayerAttributeHandler();
    }

    updateNextPlayer(channelId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot update next player: session ${channelId} not found`);
            return false;
        }
        const nextPlayerId = this.determineNextPlayerId(session);

        if (nextPlayerId !== session.state.nextPlayerId) {
            if (nextPlayerId) {
                this.emitNextPlayerChanged(channelId, nextPlayerId);
            }
        }

        return this.updateSessionNextPlayer(channelId, nextPlayerId);
    }

    advanceToNextPlayer(channelId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot advance turn: session ${channelId} not found`);
            return false;
        }
        const nextPlayerId = session.state.nextPlayerId;
        if (!nextPlayerId) {
            this.logger.warn(`No valid next player found for session ${channelId}`);
            return false;
        }
        return this.executePlayerTurnChange(channelId, nextPlayerId);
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
            this.logger.warn(`Cannot check auto-end turn: session ${channelId} not found`);
            return;
        }

        if (session.state.currentTurnPlayerId !== playerId) {
            return;
        }

        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) {
            this.logger.warn(`Cannot check auto-end turn: player ${playerId} not found`);
            return;
        }

        const hasNoSpeed = player.attributes[Attribute.Speed] <= 0;
        const hasNoActions = player.actionsPerRound <= 0;
        const hasPlayersAround = this.hasPlayersAround(session, playerId);

        this.logger.log(
            `Auto-end turn check for player ${playerId}: ` +
                `Speed: ${player.attributes[Attribute.Speed]}, ` +
                `Actions: ${player.actionsPerRound}, ` +
                `Has players around: ${hasPlayersAround}`,
        );

        const cannotDoAnything = hasNoSpeed && (hasNoActions || !hasPlayersAround);

        if (cannotDoAnything) {
            this.logger.log(
                `Auto-ending turn for player ${playerId} - ` +
                    `No speed: ${hasNoSpeed}, No actions: ${hasNoActions}, Players around: ${hasPlayersAround}`,
            );

            this.handleForwardTurn(channelId, playerId);
        }
    }

    private hasPlayersAround(session: LiveSession, playerId: string): boolean {
        const currentPlayer = session.participants.find((p) => p.id === playerId);
        if (!currentPlayer) return false;

        this.logger.debug(`Checking for players around ${playerId} at position (${currentPlayer.position.row}, ${currentPlayer.position.col})`);

        const nearbyPlayers = session.participants.filter((other) => {
            if (other.id === playerId || other.hasAbandoned) return false;

            const distance = this.calculateDistance(currentPlayer.position, other.position);
            const isNearby = distance <= this.proximityThreshold;

            this.logger.debug(
                `Player ${other.id} at (${other.position.row}, ${other.position.col}), ` + `distance: ${distance}, is nearby: ${isNearby}`,
            );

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
        this.advanceToNextPlayer(channelId);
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
            this.updateNextPlayer(channelId);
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

    private executePlayerTurnChange(channelId: string, nextPlayerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot execute turn change: session ${channelId} not found`);
            return false;
        }

        this.resetAllPlayersActions(channelId);

        this.gameStateManager.updateSessionState(channelId, (state) => {
            state.currentTurnPlayerId = nextPlayerId;
            return state;
        });

        this.emitCurrentPlayerChanged(channelId, nextPlayerId);
        const updatedSession = this.sessionOrchestrator.getSession(channelId);
        if (updatedSession) {
            const newNextPlayerId = this.determineNextPlayerId(updatedSession);
            this.updateSessionNextPlayer(channelId, newNextPlayerId);
        }

        this.checkAutoEndTurn(channelId, nextPlayerId);

        return true;
    }

    private resetAllPlayersActions(channelId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot reset player actions: session ${channelId} not found`);
            return;
        }

        this.logger.log(`Resetting actions for all players in session ${channelId}`);

        for (const participant of session.participants) {
            if (!participant.hasAbandoned) {
                this.playerManager.updateActionsPerRound(channelId, participant.id, this.defaultActionsPerRound);
            }
        }
    }

    private emitCurrentPlayerChanged(channelId: string, playerId: string): void {
        this.eventBus.emit(GameTurnEventType.CurrentPlayerChanged, {
            channelId,
            playerId,
        });
    }

    private emitNextPlayerChanged(channelId: string, playerId: string): void {
        this.eventBus.emit(GameTurnEventType.NextPlayerChanged, {
            channelId,
            playerId,
        });
    }

    private updateSessionNextPlayer(channelId: string, nextPlayerId: string | null): boolean {
        return this.gameStateManager.updateSessionState(channelId, (state) => {
            state.nextPlayerId = nextPlayerId;
            return state;
        });
    }

    private determineNextPlayerId(session: LiveSession): string | null {
        const { participants } = session;
        if (participants.length === 0) return null;
        const currentPlayerIndex = participants.findIndex((p) => p.id === session.state.currentTurnPlayerId);
        if (currentPlayerIndex === -1) return null;
        return this.findNextActivePlayer(participants, currentPlayerIndex);
    }

    private findNextActivePlayer(participants: { id: string; hasAbandoned: boolean }[], currentIndex: number): string | null {
        for (let i = 1; i <= participants.length; i++) {
            const nextIndex = (currentIndex + i) % participants.length;
            const candidate = participants[nextIndex];
            if (!candidate.hasAbandoned) {
                return candidate.id;
            }
        }
        return null;
    }
}
