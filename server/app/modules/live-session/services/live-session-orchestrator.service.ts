import { LiveSession, SessionRegistry } from '@app/modules/live-session/models/session.model';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class LiveSessionOrchestrator {
    private readonly logger = new Logger(LiveSessionOrchestrator.name);
    private readonly activeSessions: SessionRegistry = {};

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

        return true;
    }

    removeSession(roomId: string): boolean {
        if (!this.hasSession(roomId)) {
            this.logger.warn(`Attempted to remove non-existent session: ${roomId}`);
            return false;
        }

        delete this.activeSessions[roomId];
        this.logger.log(`Removed session with roomId ${roomId}`);
        return true;
    }

    getSession(roomId: string): LiveSession | null {
        return this.activeSessions[roomId] || null;
    }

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

    hasSession(roomId: string): boolean {
        return roomId in this.activeSessions;
    }

    getAllSessions(): Readonly<SessionRegistry> {
        return this.activeSessions;
    }

    getSessionCount(): number {
        return Object.keys(this.activeSessions).length;
    }

    isPlayerInSession(roomId: string, playerId: string): boolean {
        const session = this.getSession(roomId);
        if (!session) return false;

        return session.participants.some((p) => p.id === playerId);
    }
}
