import { GameTurnEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class TurnTransitionService {
    private readonly logger = new Logger(TurnTransitionService.name);
    private readonly defaultTurnDuration = 30;

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
        private readonly playerManager: PlayerManager,
    ) {}

    updateNextPlayer(channelId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot update next player: session ${channelId} not found`);
            return false;
        }

        const nextPlayerId = this.determineNextPlayerId(channelId, session.state.currentTurnPlayerId);
        if (!nextPlayerId) {
            this.logger.warn(`Cannot determine next player for session ${channelId}`);
            return false;
        }

        this.updateSessionNextPlayer(channelId, nextPlayerId);
        return true;
    }

    advanceToNextPlayer(channelId: string): boolean {
        this.logger.log(`Advancing to next player in session ${channelId}`);

        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot advance to next player: session ${channelId} not found`);
            return false;
        }

        if (!session.state.nextPlayerId) {
            this.logger.warn(`Cannot advance to next player: no next player defined for session ${channelId}`);
            return false;
        }

        return this.executePlayerTurnChange(channelId, session.state.nextPlayerId);
    }

    private executePlayerTurnChange(channelId: string, nextPlayerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return false;

        this.logger.log(`Changing turn from ${session.state.currentTurnPlayerId} to ${nextPlayerId} in session ${channelId}`);

        this.sessionOrchestrator.updateSession(channelId, (liveSession) => {
            liveSession.state.currentTurnPlayerId = nextPlayerId;
            liveSession.state.turnTimeRemaining = this.defaultTurnDuration;
        });

        this.resetAllPlayersActions(channelId);

        this.updateNextPlayer(channelId);

        this.eventBus.emit(TimerEventType.InternalTimerReset, {
            channelId,
            newTime: this.defaultTurnDuration,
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

        if (activePlayers.length === 0) {
            this.logger.warn(`No active players found in session ${channelId}`);
            return null;
        }

        return this.findNextActivePlayer(channelId, currentPlayerId);
    }

    private findNextActivePlayer(channelId: string, currentPlayerId: string): string | null {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return null;

        const participants = session.participants;
        if (participants.length <= 1) return null;

        const currentPlayerIndex = participants.findIndex((p) => p.id === currentPlayerId);
        if (currentPlayerIndex === -1) return participants[0].id;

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
        if (!player) {
            this.logger.warn(`Player ${nextPlayerId} not found in session ${channelId}`);
            return;
        }

        this.sessionOrchestrator.updateSession(channelId, (liveSession) => {
            liveSession.state.nextPlayerId = nextPlayerId;
        });

        this.emitNextPlayerChanged(channelId, nextPlayerId);

        this.logger.log(`Updated next player to ${nextPlayerId} in session ${channelId}`);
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
