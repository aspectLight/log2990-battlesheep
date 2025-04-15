import { LiveSession, SessionRegistry } from '@app/modules/live-session/models/session.model';
import { tryCatchSync } from '@app/modules/live-session/utils/async-utils';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LiveSessionOrchestrator {
    private readonly activeSessions: SessionRegistry = {};

    addSession(session: LiveSession): boolean {
        const result = tryCatchSync(() => this.executeAddSession(session));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    removeSession(roomId: string): boolean {
        const result = tryCatchSync(() => this.executeRemoveSession(roomId));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    getSession(roomId: string): LiveSession | null {
        return this.activeSessions[roomId] ?? null;
    }

    updateSession(roomId: string, updater: (session: LiveSession) => void): boolean {
        const result = tryCatchSync(() => this.executeUpdateSession(roomId, updater));

        if (result.error) {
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
            return false;
        }

        this.activeSessions[roomId] = session;

        return true;
    }

    private executeRemoveSession(roomId: string): boolean {
        if (!this.hasSession(roomId)) {
            return false;
        }

        delete this.activeSessions[roomId];
        return true;
    }

    private executeUpdateSession(roomId: string, updater: (session: LiveSession) => void): boolean {
        const session = this.getSession(roomId);
        if (!session) {
            return false;
        }

        updater(session);
        return true;
    }
}
