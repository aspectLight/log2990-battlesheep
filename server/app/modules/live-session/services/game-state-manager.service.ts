import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
import { Injectable, Logger } from '@nestjs/common';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

// Constants
const MAX_TURN_TIME_SECONDS = 60;
const MAX_PLAYERS = 4; // Match the value used in the test

@Injectable()
export class GameStateManager {
    private readonly logger = new Logger(GameStateManager.name);

    constructor(private readonly sessionOrchestrator: LiveSessionOrchestrator) {}

    updateCurrentTurnPlayer(channelId: string, newTurnPlayerId: string): boolean {
        return this.updateSessionState(channelId, (state) => {
            state.currentTurnPlayerId = newTurnPlayerId;
            return state;
        });
    }

    updateSessionAdmin(channelId: string, newAdminId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            session.hostId = newAdminId;
            this.logger.log(`Updated admin for session ${channelId} to ${newAdminId}`);
            return session;
        });
    }

    updateSessionState(channelId: string, updateFn: (state: SessionState) => SessionState): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            session.state = updateFn(session.state);
            return session;
        });
    }

    updateTurnState(channelId: string, newTurnPlayerId: string, turnTimeRemaining: number): boolean {
        return this.updateSessionState(channelId, (state) => {
            state.currentTurnPlayerId = newTurnPlayerId;
            state.turnTimeRemaining = turnTimeRemaining;
            return state;
        });
    }

    updateTurnTimeRemaining(channelId: string, timeRemaining: number): boolean {
        return this.updateSessionState(channelId, (state) => {
            state.turnTimeRemaining = timeRemaining;
            return state;
        });
    }

    updateActiveParticipantCount(channelId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const activeCount = session.participants.filter((p) => !p.hasAbandoned).length;
            session.state.activeParticipantCount = activeCount;
            return session;
        });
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

    getSessionState(channelId: string): LiveSession | null {
        return this.sessionOrchestrator.getSession(channelId);
    }
}
