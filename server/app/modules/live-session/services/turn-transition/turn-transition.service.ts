import { GAME_SESSION_CONSTANTS } from '@app/modules/live-session/constants/game-session.constants';
import { GameTurnEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class TurnTransitionService {
    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
        private readonly playerManager: PlayerManager,
    ) {}

    updateNextPlayer(channelId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return false;
        }

        const nextPlayerId = this.determineNextPlayerId(channelId, session.state.currentTurnPlayerId);
        if (!nextPlayerId) {
            return false;
        }

        this.updateSessionNextPlayer(channelId, nextPlayerId);
        return true;
    }

    advanceToNextPlayer(channelId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return false;
        if (!session.state.nextPlayerId) return false;
        return this.executePlayerTurnChange(channelId, session.state.nextPlayerId);
    }

    private executePlayerTurnChange(channelId: string, nextPlayerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return false;

        this.sessionOrchestrator.updateSession(channelId, (liveSession) => {
            liveSession.state.currentTurnPlayerId = nextPlayerId;
            liveSession.state.turnTimeRemaining = GAME_SESSION_CONSTANTS.defaultTurnTimeSeconds;
        });

        this.resetAllPlayersActions(channelId);

        this.updateNextPlayer(channelId);

        this.eventBus.emit(TimerEventType.InternalTimerReset, {
            channelId,
            newTime: GAME_SESSION_CONSTANTS.defaultTurnTimeSeconds,
        });

        this.emitCurrentPlayerChanged(channelId, nextPlayerId);
        if (session.state.nextPlayerId) {
            this.emitNextPlayerChanged(channelId, session.state.nextPlayerId);
        }

        return true;
    }

    private determineNextPlayerId(channelId: string, currentPlayerId: string): string | null {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return null;

        const activePlayers = session.participants.filter((p) => !p.hasAbandoned && p.id !== currentPlayerId);
        return activePlayers.length === 0 ? null : this.findNextActivePlayer(channelId, currentPlayerId);
    }

    private findNextActivePlayer(channelId: string, currentPlayerId: string): string | null {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return null;

        const participants = session.participants;
        if (participants.length <= 1) return null;

        const currentPlayerIndex = participants.findIndex((p) => p.id === currentPlayerId);
        return currentPlayerIndex === -1 ? participants[0].id : this.findNextNonAbandonedPlayer(participants, currentPlayerIndex);
    }

    private findNextNonAbandonedPlayer(participants: SessionParticipant[], currentPlayerIndex: number): string {
        for (let i = 1; i <= participants.length; i++) {
            const nextIndex = (currentPlayerIndex + i) % participants.length;
            const nextPlayer = participants[nextIndex];

            if (!nextPlayer.hasAbandoned) {
                return nextPlayer.id;
            }
        }

        return participants[0].id;
    }

    private updateSessionNextPlayer(channelId: string, nextPlayerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        const player = this.playerManager.getPlayer(channelId, nextPlayerId);
        if (!player) return;

        this.sessionOrchestrator.updateSession(channelId, (liveSession) => {
            liveSession.state.nextPlayerId = nextPlayerId;
        });

        this.emitNextPlayerChanged(channelId, nextPlayerId);
    }

    private emitCurrentPlayerChanged(channelId: string, playerId: string): void {
        this.eventBus.emit(GameTurnEventType.CurrentPlayerChanged, {
            channelId,
            playerId,
        });
    }

    private emitNextPlayerChanged(channelId: string, playerId: string): void {
        this.eventBus.emit(GameTurnEventType.NextPlayerChanged, {
            channelId,
            playerId,
        });
    }

    private resetAllPlayersActions(channelId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        const defaultActionsPerRound = 1;

        for (const participant of session.participants) {
            if (participant.hasAbandoned) continue;

            this.playerManager.updateActionsPerRound(channelId, participant.id, defaultActionsPerRound);
        }
    }
}
