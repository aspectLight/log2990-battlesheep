import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession, SessionRegistry } from '@app/modules/live-session/models/session.model';
import { tryCatchSync } from '@app/modules/live-session/utils/async-utils';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LiveSessionOrchestrator {
    private readonly activeSessions: SessionRegistry = {};

    addSession(session: LiveSession): boolean {
        const result = tryCatchSync(() => this.executeAddSession(session));
        return result.error ? false : result.data;
    }

    removeSession(roomId: string): boolean {
        const result = tryCatchSync(() => this.executeRemoveSession(roomId));
        return result.error ? false : result.data;
    }

    getSession(roomId: string): LiveSession | null {
        return this.activeSessions[roomId] ?? null;
    }

    updateSession(roomId: string, updater: (session: LiveSession) => void): boolean {
        const result = tryCatchSync(() => this.executeUpdateSession(roomId, updater));
        return result.error ? false : result.data;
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
        return !session ? false : session.participants.some((p) => p.id === playerId);
    }

    findSessionAndPlayer(channelId: string, playerId: string): [LiveSession | null, SessionParticipant | undefined] {
        const session = this.getSession(channelId);
        if (!session) {
            return [null, undefined];
        }

        const player = session.participants.find((p) => p.id === playerId);
        return [session, player];
    }

    private executeAddSession(session: LiveSession): boolean {
        const { roomId } = session;
        return this.hasSession(roomId) ? false : ((this.activeSessions[roomId] = session), true);
    }

    private executeRemoveSession(roomId: string): boolean {
        if (!this.hasSession(roomId)) return false;
        delete this.activeSessions[roomId];
        return true;
    }

    private executeUpdateSession(roomId: string, updater: (session: LiveSession) => void): boolean {
        const session = this.getSession(roomId);
        if (!session) return false;
        updater(session);
        return true;
    }
}
