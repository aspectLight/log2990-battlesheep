import { LiveSession, SessionRegistry } from '@app/modules/live-session/models/session.model';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Service responsible for managing live game sessions
 * Acts as a central registry for all active game sessions, providing:
 * - Session creation and removal
 * - Session lookup and validation
 * - Session state updates
 */
@Injectable()
export class LiveSessionOrchestrator {
    private readonly logger = new Logger(LiveSessionOrchestrator.name);
    private readonly activeSessions: SessionRegistry = {};

    /**
     * Adds a new session to the orchestrator
     * @param session The live session to add
     * @returns True if session was added successfully, false if a session with the same ID already exists
     */
    addSession(session: LiveSession): boolean {
        const { roomId } = session;

        if (this.hasSession(roomId)) {
            this.logger.warn(`Session with roomId ${roomId} already exists`);
            return false;
        }

        this.logger.log(`Adding new session with roomId ${roomId}`);
        this.logger.log(`Session details: hostId=${session.hostId}, participants=${session.participants.length}`);

        this.activeSessions[roomId] = session;
        this.logger.log(`Added new session with roomId ${roomId}. Total active sessions: ${this.getSessionCount()}`);

        // // Set up event listener for game end
        // session.onGameEnd.subscribe(() => {
        //     this.handleGameEnd(roomId);
        // });

        return true;
    }

    /**
     * Removes a session from the orchestrator
     * @param roomId The room ID of the session to remove
     * @returns True if removed successfully, false if the session wasn't found
     */
    removeSession(roomId: string): boolean {
        if (!this.hasSession(roomId)) {
            this.logger.warn(`Attempted to remove non-existent session: ${roomId}`);
            return false;
        }

        delete this.activeSessions[roomId];
        this.logger.log(`Removed session with roomId ${roomId}`);
        return true;
    }

    /**
     * Gets a session by its room ID
     * @param roomId The room ID of the session to get
     * @returns The session or null if not found
     */
    getSession(roomId: string): LiveSession | null {
        return this.activeSessions[roomId] || null;
    }

    /**
     * Updates a session using an updater function
     * @param roomId The room ID of the session to update
     * @param updater Function that receives the current session and returns the updated session
     * @returns True if the session was updated successfully, false if not found
     */
    updateSession(roomId: string, updater: (session: LiveSession) => void): boolean {
        try {
            const session = this.getSession(roomId);
            if (!session) {
                this.logger.warn(`Cannot update session: No session found with roomId ${roomId}`);
                return false;
            }

            updater(session);
            return true;
        } catch (error) {
            this.logger.error(`Error updating session ${roomId}: ${error instanceof Error ? error.message : String(error)}`);
            return false;
        }
    }

    /**
     * Checks if a session exists
     * @param roomId The room ID to check
     * @returns True if the session exists, false otherwise
     */
    hasSession(roomId: string): boolean {
        return roomId in this.activeSessions;
    }

    /**
     * Gets a readonly copy of all active sessions
     * @returns All active sessions in a read-only registry
     */
    getAllSessions(): Readonly<SessionRegistry> {
        return this.activeSessions;
    }

    /**
     * Gets the number of active sessions
     * @returns The number of active sessions
     */
    getSessionCount(): number {
        return Object.keys(this.activeSessions).length;
    }

    /**
     * Checks if a player is in a specific session
     * @param roomId The room ID to check
     * @param playerId The player ID to check
     * @returns True if the player is in the session, false otherwise
     */
    isPlayerInSession(roomId: string, playerId: string): boolean {
        const session = this.getSession(roomId);
        if (!session) return false;

        return session.participants.some((p) => p.id === playerId);
    }

    // /**
    //  * Handle game end event by cleaning up resources
    //  * @param roomId Room ID of the ended game
    //  */
    // private handleGameEnd(roomId: string): void {
    //     this.logger.log(`Game ended for session ${roomId}, starting cleanup`);

    //     // Clean up the waiting room session resources
    //     this.sessionTransition.cleanupAfterGameEnd(roomId);

    //     // Remove from live session registry
    //     this.removeSession(roomId);
    // }
}
