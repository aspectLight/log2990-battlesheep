import { GameStateEventType } from '@app/modules/live-session/events/types/game-state.event-type';
import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
import { Injectable, Logger } from '@nestjs/common';
import { EventBusService } from './event-bus.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

const MAX_TURN_TIME_SECONDS = 60;
const MAX_PLAYERS = 4;

/**
 * Service responsible for managing game state modifications
 */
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

    /**
     * Updates the current turn player ID
     * @param channelId The session channel ID
     * @param newTurnPlayerId The ID of the player whose turn it is
     * @returns True if the update was successful, false otherwise
     */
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

    /**
     * Updates the session state with a custom function
     * @param channelId The session channel ID
     * @param updateFn A function that updates the session state
     * @returns True if the update was successful, false otherwise
     */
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

    /**
     * Updates the turn state with a new turn player and remaining time
     * @param channelId The session channel ID
     * @param newTurnPlayerId The ID of the player whose turn it is
     * @param turnTimeRemaining The time remaining for the current turn
     * @returns True if the update was successful, false otherwise
     */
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

    /**
     * Updates the turn time remaining
     * @param channelId The session channel ID
     * @param timeRemaining The time remaining for the current turn
     * @returns True if the update was successful, false otherwise
     */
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

    /**
     * Updates the active participant count
     * @param channelId The session channel ID
     * @returns True if the update was successful, false otherwise
     */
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

    /**
     * Updates the player count in session config
     * @param channelId The session channel ID
     * @param count The new player count
     * @returns True if the update was successful, false otherwise
     */
    updatePlayerCount(channelId: string, count: number): boolean {
        if (count < 0) {
            this.logger.warn(`Invalid player count: ${count}`);
            return false;
        }

        if (count > MAX_PLAYERS) {
            this.logger.warn(`Player count exceeds maximum allowed: ${count}`);
            return false;
        }

        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot update state: Session ${channelId} not found`);
            return false;
        }

        session.config.numberOfPlayers = count;
        const result = this.sessionOrchestrator.updateSession(channelId, () => session);

        if (result) {
            this.logger.debug(`Updated player count for channel ${channelId}: ${count}`);
        }

        return result;
    }

    /**
     * Advances to the next turn
     * @param channelId The session channel ID
     * @param turnTimeRemaining The time remaining for the next turn
     * @returns True if the update was successful, false otherwise
     */
    advanceToNextTurn(channelId: string, turnTimeRemaining: number): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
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

        const result = this.updateTurnState(channelId, nextPlayer.id, turnTimeRemaining);

        if (result) {
            this.logger.debug(`Advanced turn for channel ${channelId}: ${nextPlayer.id}, ${turnTimeRemaining}s`);
        }

        return result;
    }

    /**
     * Gets the current state of a session
     * @param channelId The session channel ID
     * @returns The session state if found, null otherwise
     */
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
