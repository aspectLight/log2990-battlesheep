import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';
import { CombatEndedEvent, MovementCompletedEvent, PlayerAbandonedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType, PlayerAbandonmentType, PlayerEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { GameplayActionTrackerService } from '@app/modules/live-session/services/gameplay-action-tracker/gameplay-action-tracker.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { TurnTransitionService } from '@app/modules/live-session/services/turn-transition/turn-transition.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, OnModuleInit } from '@nestjs/common';

@Injectable()
export class TurnConditionService implements OnModuleInit {
    private readonly transitionThresholdSec = TIMER_CONSTANTS.transitionThresholdSec;

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
        private readonly playerManager: PlayerManager,
        private readonly turnTransition: TurnTransitionService,
        private readonly gameplayActionTracker: GameplayActionTrackerService,
    ) {}

    onModuleInit(): void {
        this.setupTimerExpirationHandler();
        this.setupPlayerAbandonmentHandler();
        this.setupPlayerPositionHandler();
        this.setupCombatCompletionHandler();
    }

    handleForwardTurn(channelId: string, playerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return false;
        }

        if (session.state.currentTurnPlayerId !== playerId) {
            return false;
        }

        this.eventBus.emit(TimerEventType.InternalTimerReset, {
            channelId,
            newTime: this.transitionThresholdSec,
        });

        return true;
    }

    private checkAutoEndTurn(channelId: string, playerId: string): void {
        if (!this.validateTurnState(channelId, playerId)) {
            return;
        }

        if (this.checkPlayerResourcesExhausted(channelId, playerId)) {
            this.handleForwardTurn(channelId, playerId);
        }
    }

    private validateTurnState(channelId: string, playerId: string): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return false;
        }

        if (session.state.currentTurnPlayerId !== playerId) {
            return false;
        }

        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) {
            return false;
        }

        return true;
    }

    private checkPlayerResourcesExhausted(channelId: string, playerId: string): boolean {
        const player = this.playerManager.getPlayer(channelId, playerId);

        const hasNoSpeed = player.attributes[Attribute.Speed] <= 0;
        const hasNoActions = player.actionsPerRound <= 0;
        const hasNoAvailableActions = !this.gameplayActionTracker.playerHasAvailableActions(channelId, playerId);

        return hasNoSpeed && (hasNoActions || hasNoAvailableActions);
    }

    private setupTimerExpirationHandler(): void {
        this.eventBus.on(TimerEventType.TimerExpired, (event) => this.handleTimerExpiration(event.channelId));
    }

    private handleTimerExpiration(channelId: string): void {
        this.turnTransition.advanceToNextPlayer(channelId);
    }

    private setupPlayerAbandonmentHandler(): void {
        this.eventBus.on(PlayerAbandonmentType.PlayerAbandoned, (event: PlayerAbandonedEvent) => {
            if (event.isCurrentTurnPlayer) {
                this.handleCurrentPlayerAbandonment(event);
            }

            this.handleNextPlayerAbandonment(event.channelId, event.playerId);
        });
    }

    private setupPlayerPositionHandler(): void {
        this.eventBus.on(PlayerEventType.MovementCompleted, (event: MovementCompletedEvent) => {
            this.checkAutoEndTurn(event.channelId, event.playerId);
        });
    }

    private setupCombatCompletionHandler(): void {
        this.eventBus.on(CombatEventType.CombatEnded, (event: CombatEndedEvent) => {
            this.handleCombatCompletion(event);
        });
    }

    private handleCombatCompletion(event: CombatEndedEvent): void {
        const { channelId, loserId } = event;
        if (!loserId) return;

        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        if (session.state.currentTurnPlayerId === loserId) {
            this.turnTransition.advanceToNextPlayer(channelId);
        }
    }

    private handleCurrentPlayerAbandonment(event: PlayerAbandonedEvent): void {
        const session = this.sessionOrchestrator.getSession(event.channelId);
        if (!session) return;
        this.adjustTimerForAbandonedPlayer(event.channelId, session.state.turnTimeRemaining);
    }

    private handleNextPlayerAbandonment(channelId: string, playerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        if (session.state.nextPlayerId === playerId) {
            this.turnTransition.updateNextPlayer(channelId);
        }
    }

    private adjustTimerForAbandonedPlayer(channelId: string, currentTime: number): void {
        if (currentTime > this.transitionThresholdSec) {
            this.eventBus.emit(TimerEventType.InternalTimerReset, {
                channelId,
                newTime: this.transitionThresholdSec,
            });
        }
    }
}
