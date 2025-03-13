import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
import { Injectable, Logger } from '@nestjs/common';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

/**
 * Service responsible for managing game state modifications
 */
@Injectable()
export class GameStateManager {
    private readonly logger = new Logger(GameStateManager.name);

    constructor(private readonly sessionOrchestrator: LiveSessionOrchestrator) {}

    /**
     * Updates the current turn player ID
     * @param channelId The session channel ID
     * @param newTurnPlayerId The ID of the player whose turn it is
     * @returns True if the update was successful, false otherwise
     */
    updateCurrentTurnPlayer(channelId: string, newTurnPlayerId: string): boolean {
        return this.updateSessionState(channelId, (state) => {
            state.currentTurnPlayerId = newTurnPlayerId;
            return state;
        });
    }

    /**
     * Updates the session state with a custom function
     * @param channelId The session channel ID
     * @param updateFn A function that updates the session state
     * @returns True if the update was successful, false otherwise
     */
    updateSessionState(channelId: string, updateFn: (state: SessionState) => SessionState): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            session.state = updateFn(session.state);
            return session;
        });
    }

    /**
     * Updates the turn state with a new turn player and remaining time
     * @param channelId The session channel ID
     * @param newTurnPlayerId The ID of the player whose turn it is
     * @param turnTimeRemaining The time remaining for the current turn
     * @returns True if the update was successful, false otherwise
     */
    updateTurnState(channelId: string, newTurnPlayerId: string, turnTimeRemaining: number): boolean {
        return this.updateSessionState(channelId, (state) => {
            state.currentTurnPlayerId = newTurnPlayerId;
            state.turnTimeRemaining = turnTimeRemaining;
            return state;
        });
    }

    /**
     * Updates the turn time remaining
     * @param channelId The session channel ID
     * @param timeRemaining The time remaining for the current turn
     * @returns True if the update was successful, false otherwise
     */
    updateTurnTimeRemaining(channelId: string, timeRemaining: number): boolean {
        return this.updateSessionState(channelId, (state) => {
            state.turnTimeRemaining = timeRemaining;
            return state;
        });
    }

    /**
     * Updates the active participant count based on non-abandoned players
     * @param channelId The session channel ID
     * @returns True if the update was successful, false otherwise
     */
    updateActiveParticipantCount(channelId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const activeCount = session.participants.filter((p) => !p.hasAbandoned).length;
            session.state.activeParticipantCount = activeCount;
            return session;
        });
    }

    /**
     * Updates the player count in the session config
     * @param channelId The session channel ID
     * @param newCount The new player count
     * @returns True if the update was successful, false otherwise
     */
    updatePlayerCount(channelId: string, newCount: number): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            session.config.numberOfPlayers = newCount;
            return session;
        });
    }

    /**
     * Advances the game to the next turn, updating turn player and time
     * @param channelId The session channel ID
     * @param turnDurationSeconds The duration of a turn in seconds
     * @returns True if the update was successful, false otherwise
     */
    advanceToNextTurn(channelId: string, turnDurationSeconds: number): boolean {
        const session = this.getSessionState(channelId);
        if (!session) {
            this.logger.warn(`Cannot advance turn: Session ${channelId} not found`);
            return false;
        }

        const activePlayers = session.participants.filter((p) => !p.hasAbandoned);
        if (activePlayers.length === 0) {
            this.logger.warn(`Cannot advance turn: No active players in session ${channelId}`);
            return false;
        }

        const currentTurnIdx = activePlayers.findIndex((p) => p.id === session.state.currentTurnPlayerId);
        const nextTurnIdx = (currentTurnIdx + 1) % activePlayers.length;
        const nextPlayerId = activePlayers[nextTurnIdx].id;

        return this.updateTurnState(channelId, nextPlayerId, turnDurationSeconds);
    }

    /**
     * Gets the current state of a session
     * @param channelId The session channel ID
     * @returns The session state if found, null otherwise
     */
    getSessionState(channelId: string): LiveSession | null {
        return this.sessionOrchestrator.getSession(channelId);
    }
}
