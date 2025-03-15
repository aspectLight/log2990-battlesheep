import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';

import { PlayerAbandonedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/payloads/player.event-payload';
import { GameTurnEventType } from '@app/modules/live-session/events/types/game-turn.event-type';
import { PlayerAbandonmentType, PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/types/player.event-type';
import { TimerEventType } from '@app/modules/live-session/events/types/timer.event-type';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { EventBusService } from './event-bus.service';
import { GameStateManager } from './game-state-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
import { PlayerManager } from './player-manager.service';

/**
 * Service responsible for handling player turns and turn transitions
 * This service:
 * - Listens to timer events and player abandonment events
 * - Determines when to start turn transitions
 * - Manages the turn change process
 * - Calculates and tracks the next player for each session
 */
@Injectable()
export class TurnHandlerService implements OnModuleInit {
    private readonly logger = new Logger(TurnHandlerService.name);
    private readonly transitionThresholdSec = TIMER_CONSTANTS.transitionThresholdSec;

    private readonly proximityThreshold = 5;

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly gameStateManager: GameStateManager,
        private readonly eventBus: EventBusService,
        private readonly playerManager: PlayerManager,
    ) {}

    /**
     * Subscribe to timer events and player abandonment events
     */
    onModuleInit(): void {
        this.setupTimerExpirationHandler();
        this.setupPlayerAbandonmentHandler();
        this.setupPlayerPositionHandler();
        this.setupPlayerAttributeHandler();
    }

    /**
     * Updates the next player information in the session state
     */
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

    /**
     * Advances the turn to the next player
     * Updates the game state and emits events
     */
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

    /**
     * Handles a player forwarding their turn to the next player
     * @param channelId The channel ID of the session
     * @param playerId The ID of the player forwarding their turn
     * @returns True if the turn was forwarded successfully, false otherwise
     */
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

    /**
     * Check if a player's turn should end automatically (no speed or no players around)
     * @param channelId The channel ID of the session
     * @param playerId The ID of the player to check
     */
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
        const hasNoPlayersAround = !this.hasPlayersAround(session, playerId);

        if (hasNoSpeed || hasNoPlayersAround) {
            this.logger.log(`Auto-ending turn for player ${playerId} - No speed: ${hasNoSpeed}, No players around: ${hasNoPlayersAround}`);

            this.handleForwardTurn(channelId, playerId);
        }
    }

    /**
     * Check if there are any players around a given player
     * @param session The live session
     * @param playerId The ID of the player to check around
     * @returns True if there are players around, false otherwise
     */
    private hasPlayersAround(session: LiveSession, playerId: string): boolean {
        const currentPlayer = session.participants.find((p) => p.id === playerId);
        if (!currentPlayer) return false;

        return session.participants.some((other) => {
            if (other.id === playerId || other.hasAbandoned) return false;

            const distance = this.calculateDistance(currentPlayer.position, other.position);
            return distance <= this.proximityThreshold;
        });
    }

    /**
     * Calculate the distance between two grid coordinates
     */
    private calculateDistance(posA: GridCoordinate, posB: GridCoordinate): number {
        return Math.abs(posA.row - posB.row) + Math.abs(posA.col - posB.col);
    }

    /**
     * Sets up subscription to timer expiration events
     */
    private setupTimerExpirationHandler(): void {
        this.eventBus.on(TimerEventType.TimerExpired, (event) => this.handleTimerExpiration(event.channelId));
    }

    /**
     * Handles timer expiration events
     */
    private handleTimerExpiration(channelId: string): void {
        this.logger.log(`Received timer expiration event for channel: ${channelId}`);
        this.advanceToNextPlayer(channelId);
    }

    /**
     * Sets up subscription to player abandonment events
     */
    private setupPlayerAbandonmentHandler(): void {
        this.eventBus.on(PlayerAbandonmentType.PlayerAbandoned, (event: PlayerAbandonedEvent) => {
            this.logger.log(`Player abandonment detected: ${event.playerId} in session ${event.channelId}`);

            if (event.isCurrentTurnPlayer) {
                this.handleCurrentPlayerAbandonment(event);
            }

            this.handleNextPlayerAbandonment(event.channelId, event.playerId);
        });
    }

    /**
     * Sets up subscription to player position update events
     */
    private setupPlayerPositionHandler(): void {
        this.eventBus.on(PlayerEventType.PositionUpdated, (event: PlayerPositionUpdatedEvent) => {
            this.checkAutoEndTurn(event.channelId, event.playerId);
        });
    }

    /**
     * Sets up subscription to player attribute change events
     * Currently listening for movement points (speed) changes
     */
    private setupPlayerAttributeHandler(): void {
        this.eventBus.on(PlayerEventType.PositionUpdated, (event: PlayerPositionUpdatedEvent) => {
            if (event.updateType === PositionUpdateType.Movement) {
                this.checkAutoEndTurn(event.channelId, event.playerId);
            }
        });
    }

    /**
     * Handles abandonment events for the current turn player
     */
    private handleCurrentPlayerAbandonment(event: PlayerAbandonedEvent): void {
        this.logger.log(`Received abandonment event for current turn player in channel: ${event.channelId}`);
        const session = this.sessionOrchestrator.getSession(event.channelId);
        if (!session) return;
        this.adjustTimerForAbandonedPlayer(event.channelId, session.state.turnTimeRemaining);
    }

    /**
     * Handles abandonment events for the next player
     * If the abandoned player was the next player, we need to recalculate
     */
    private handleNextPlayerAbandonment(channelId: string, playerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        if (session.state.nextPlayerId === playerId) {
            this.logger.log(`Next player ${playerId} abandoned the game. Recalculating next player.`);
            this.updateNextPlayer(channelId);
        }
    }

    /**
     * Adjusts the timer when a player abandons during their turn
     */
    private adjustTimerForAbandonedPlayer(channelId: string, currentTime: number): void {
        if (currentTime > this.transitionThresholdSec) {
            this.logger.log(`Forwarding timer to ${this.transitionThresholdSec}s due to player abandonment`);
            this.eventBus.emit(TimerEventType.InternalTimerReset, {
                channelId,
                newTime: this.transitionThresholdSec,
            });
        }
    }

    /**
     * Executes the turn change to the next player
     */
    private executePlayerTurnChange(channelId: string, nextPlayerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot execute turn change: session ${channelId} not found`);
            return false;
        }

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

        return true;
    }

    /**
     * Emits a current player changed event
     */
    private emitCurrentPlayerChanged(channelId: string, playerId: string): void {
        this.eventBus.emit(GameTurnEventType.CurrentPlayerChanged, {
            channelId,
            playerId,
        });
    }

    /**
     * Emits a next player changed event
     */
    private emitNextPlayerChanged(channelId: string, playerId: string): void {
        this.eventBus.emit(GameTurnEventType.NextPlayerChanged, {
            channelId,
            playerId,
        });
    }

    /**
     * Updates the next player in the session state
     */
    private updateSessionNextPlayer(channelId: string, nextPlayerId: string | null): boolean {
        return this.gameStateManager.updateSessionState(channelId, (state) => {
            state.nextPlayerId = nextPlayerId;
            return state;
        });
    }

    /**
     * Determines the next player based on current game state
     */
    private determineNextPlayerId(session: LiveSession): string | null {
        const { participants } = session;
        if (participants.length === 0) return null;
        const currentPlayerIndex = participants.findIndex((p) => p.id === session.state.currentTurnPlayerId);
        if (currentPlayerIndex === -1) return null;
        return this.findNextActivePlayer(participants, currentPlayerIndex);
    }

    /**
     * Finds the next active (non-abandoned) player in the participants list
     */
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
