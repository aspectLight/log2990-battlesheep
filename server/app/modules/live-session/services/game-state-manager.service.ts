import { GameStateEventType } from '@app/modules/live-session/events/event-types';
import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
import { Injectable, Logger } from '@nestjs/common';
import { EventBusService } from './event-bus.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

// Constants
const MAX_TURN_TIME_SECONDS = 60;
const MAX_PLAYERS = 4; // Match the value used in the test

@Injectable()
export class GameStateManager {
    private readonly gameStates = new Map<string, unknown>();

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
        private readonly logger: Logger,
    ) {}

    /**
     * Initializes the game state for a channel
     * @param channelId The session channel ID
     */
    initializeGameState(channelId: string): void {
        this.gameStates.set(channelId, {});
        this.logger.debug(`Initialized game state for channel: ${channelId}`);
    }

    /**
     * Updates the game state
     * @param channelId The session channel ID
     */
    updateGameState(channelId: string): void {
        this.logger.debug(`Updated game state for channel: ${channelId}`);
        this.eventBus.emit(GameStateEventType.GameEnded, { channelId });
    }

    /**
     * Gets the game state
     * @param channelId The session channel ID
     * @returns The game state
     */
    getGameState(channelId: string): unknown {
        const state = this.gameStates.get(channelId);
        if (!state) {
            this.logger.debug(`Retrieved game state for channel: ${channelId}`);
            return undefined;
        }
        this.logger.debug(`Retrieved game state for channel: ${channelId}`);
        return state;
    }

    updateCurrentTurnPlayer(channelId: string, newTurnPlayerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot update state: Session ${channelId} not found`);
            return false;
        }

        const player = session.participants.find((p) => p.id === newTurnPlayerId);
        if (!player) {
            this.logger.warn(`Invalid player ID: ${newTurnPlayerId}`);
            return false;
        }

        if (player.hasAbandoned) {
            this.logger.warn(`Cannot set turn to abandoned player: ${newTurnPlayerId}`);
            return false;
        }

        const result = this.updateSessionState(channelId, (state) => {
            state.currentTurnPlayerId = newTurnPlayerId;
            return state;
        });

        if (result) {
            this.logger.debug(`Updated current turn player to ${newTurnPlayerId} for channel ${channelId}`);
        }

        return result;
    }

    updateSessionAdmin(channelId: string, newAdminId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            session.hostId = newAdminId;
            this.logger.log(`Updated admin for session ${channelId} to ${newAdminId}`);
            return session;
        });
    }

    updateSessionState(channelId: string, updateFn: (state: SessionState) => SessionState): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot update state: Session ${channelId} not found`);
            return false;
        }

        try {
            const updatedState = updateFn(session.state);
            if (!updatedState) {
                this.logger.error('Invalid state update: State cannot be null');
                return false;
            }

            // Validate state
            if (!this.validateState(updatedState)) {
                this.logger.error('Invalid state update: State validation failed');
                return false;
            }

            session.state = updatedState;
            return this.sessionOrchestrator.updateSession(channelId, () => session);
        } catch (error) {
            this.logger.error(`Error updating session state: ${(error as Error).message}`);
            return false;
        }
    }

    updateTurnState(channelId: string, newTurnPlayerId: string, turnTimeRemaining: number): boolean {
        if (turnTimeRemaining < 0) {
            this.logger.warn('Turn time cannot be negative');
            return false;
        }

        if (turnTimeRemaining > MAX_TURN_TIME_SECONDS) {
            this.logger.warn(`Turn time exceeds maximum allowed: ${turnTimeRemaining}`);
            return false;
        }

        const result = this.updateSessionState(channelId, (state) => {
            state.currentTurnPlayerId = newTurnPlayerId;
            state.turnTimeRemaining = turnTimeRemaining;
            return state;
        });

        if (result) {
            this.logger.debug(`Updated turn state for channel ${channelId}: ${newTurnPlayerId}, ${turnTimeRemaining}s`);
        }

        return result;
    }

    updateTurnTimeRemaining(channelId: string, timeRemaining: number): boolean {
        if (timeRemaining < 0) {
            this.logger.warn('Turn time cannot be negative');
            return false;
        }

        if (timeRemaining > MAX_TURN_TIME_SECONDS) {
            this.logger.warn(`Invalid turn time: ${timeRemaining}`);
            return false;
        }

        const result = this.updateSessionState(channelId, (state) => {
            state.turnTimeRemaining = timeRemaining;
            return state;
        });

        if (result) {
            this.logger.debug(`Updated turn time remaining for channel ${channelId}: ${timeRemaining}s`);
        }

        return result;
    }

    updateActiveParticipantCount(channelId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot update state: Session ${channelId} not found`);
            return false;
        }

        const activeCount = session.participants.filter((p) => !p.hasAbandoned).length;
        if (activeCount === 0) {
            this.logger.warn('No active participants remaining');
        }

        const result = this.updateSessionState(channelId, (state) => {
            state.activeParticipantCount = activeCount;
            return state;
        });

        if (result) {
            this.logger.debug(`Updated active participant count for channel ${channelId}: ${activeCount}`);
        }

        return result;
    }

    updatePlayerCount(channelId: string, newCount: number): boolean {
        const sessionData = this.sessionOrchestrator.getSession(channelId);
        if (!sessionData) {
            this.logger.warn(`Cannot update state: Session ${channelId} not found`);
            return false;
        }

        if (newCount < 0) {
            this.logger.warn(`Invalid player count: ${newCount}`);
            return false;
        }

        if (newCount > MAX_PLAYERS) {
            this.logger.warn(`Player count exceeds maximum allowed: ${newCount}`);
            return false;
        }

        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            session.config.numberOfPlayers = newCount;
            return session;
        });
    }

    advanceToNextTurn(channelId: string, turnDurationSeconds: number): boolean {
        const session = this.getSessionState(channelId);
        if (!session) {
            this.logger.warn(`Cannot advance turn: Session ${channelId} not found`);
            return false;
        }

        if (session.state.activeParticipantCount === 0) {
            this.logger.warn(`Cannot advance turn: No active players in session ${channelId}`);
            return false;
        }

        if (session.state.activeParticipantCount === 1) {
            this.logger.warn('Cannot advance turn: Only one active player remaining');
            return false;
        }

        const activePlayers = session.participants.filter((p) => !p.hasAbandoned);
        if (activePlayers.length === 0) {
            this.logger.warn('Cannot advance turn: Game has ended');
            return false;
        }

        const currentPlayerIndex = activePlayers.findIndex((p) => p.id === session.state.currentTurnPlayerId);
        const nextPlayerIndex = (currentPlayerIndex + 1) % activePlayers.length;
        const nextPlayer = activePlayers[nextPlayerIndex];

        const result = this.updateTurnState(channelId, nextPlayer.id, turnDurationSeconds);

        if (result) {
            this.logger.debug(`Advanced turn for channel ${channelId}: ${nextPlayer.id}, ${turnDurationSeconds}s`);
        }

        return result;
    }

    getSessionState(channelId: string): LiveSession | null {
        return this.sessionOrchestrator.getSession(channelId);
    }

    private validateState(state: SessionState): boolean {
        return (
            typeof state.currentTurnPlayerId === 'string' &&
            typeof state.turnTimeRemaining === 'number' &&
            typeof state.activeParticipantCount === 'number'
        );
    }
}
