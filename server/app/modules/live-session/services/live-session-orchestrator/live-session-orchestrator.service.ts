import { LiveSession, SessionRegistry } from '@app/modules/live-session/models/session.model';
import { tryCatchSync } from '@app/modules/live-session/utils/async-utils';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class LiveSessionOrchestrator {
    private readonly logger = new Logger(LiveSessionOrchestrator.name);
    private readonly activeSessions: SessionRegistry = {};

    addSession(session: LiveSession): boolean {
        const result = tryCatchSync(() => this.executeAddSession(session));

        if (result.error) {
            this.logger.error(`Error adding session: ${result.error.message}`);
            return false;
        }

        return result.data;
    }

    removeSession(roomId: string): boolean {
        const result = tryCatchSync(() => this.executeRemoveSession(roomId));

        if (result.error) {
            this.logger.error(`Error removing session: ${result.error.message}`);
            return false;
        }

        return result.data;
    }

    getSession(roomId: string): LiveSession | null {
        return this.activeSessions[roomId] || null;
    }

    updateSession(roomId: string, updater: (session: LiveSession) => void): boolean {
        const result = tryCatchSync(() => this.executeUpdateSession(roomId, updater));

        if (result.error) {
            this.logger.error(`Error updating session ${roomId}: ${result.error.message}`);
            return false;
        }

        return result.data;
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

    private executeAddSession(session: LiveSession): boolean {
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

    private executeRemoveSession(roomId: string): boolean {
        if (!this.hasSession(roomId)) {
            this.logger.warn(`Attempted to remove non-existent session: ${roomId}`);
            return false;
        }

        delete this.activeSessions[roomId];
        this.logger.log(`Removed session with roomId ${roomId}`);
        return true;
    }

    private executeUpdateSession(roomId: string, updater: (session: LiveSession) => void): boolean {
        const session = this.getSession(roomId);
        if (!session) {
            this.logger.warn(`Cannot update session: No session found with roomId ${roomId}`);
            return false;
        }

        updater(session);
        return true;
    }
}
