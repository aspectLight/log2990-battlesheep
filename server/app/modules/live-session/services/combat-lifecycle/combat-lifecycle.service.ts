import { CombatEndedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEndReasonType, CombatEventType, PlayerEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { CombatEndEventParams } from '@app/modules/live-session/interfaces/combat.interface';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { CombatFactory } from '@app/modules/live-session/services/combat-factory/combat-factory.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { CombatTimerService } from '@app/modules/live-session/services/combat-timer/combat-timer.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { PlayerRespawnService } from '@app/modules/live-session/services/player-respawn/player-respawn.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class CombatLifecycleService {
    @Inject(PlayerManager)
    private readonly playerManager: PlayerManager;

    @Inject(LiveSessionOrchestrator)
    private readonly sessionOrchestrator: LiveSessionOrchestrator;

    @Inject(CombatTimerService)
    private readonly combatTimerService: CombatTimerService;

    @Inject(EventBusService)
    private readonly eventBus: EventBusService;

    @Inject(PlayerRespawnService)
    private readonly playerRespawnService: PlayerRespawnService;

    @Inject(CombatOrchestratorService)
    private readonly combatOrchestrator: CombatOrchestratorService;

    @Inject(CombatFactory)
    private readonly combatFactory: CombatFactory;

    initializeCombat(attackerId: string, defenderId: string, channelId: string): CombatState {
        this.pauseGameTimer(channelId);

        const combatState = this.combatFactory.createCombat(attackerId, defenderId, channelId);
        if (!combatState) {
            return null;
        }

        this.combatOrchestrator.addCombat(combatState);
        this.combatTimerService.startTimer(channelId, attackerId, defenderId);

        return combatState;
    }

    handlePlayerVictory(channelId: string, attackerId: string, defenderId: string, winnerId: string): void {
        const loserId = winnerId === attackerId ? defenderId : attackerId;
        const loser = this.playerManager.getPlayer(channelId, loserId);

        this.handlePlayerDefeat(channelId, loserId, loser);
        this.playerManager.incrementCombatsWon(channelId, winnerId);

        const winner = this.playerManager.getPlayer(channelId, winnerId);
        if (winner) {
            const winnerHealthValue = winner.maxAttributes[Attribute.Health];
            this.playerManager.updateAttributes(channelId, winnerId, {
                [Attribute.Health]: winnerHealthValue,
            });

            this.eventBus.emit(PlayerEventType.AttributeUpdated, {
                channelId,
                playerId: winnerId,
                attributeType: Attribute.Health,
                newValue: winnerHealthValue,
            });

            this.eventBus.emit(CombatEventType.CombatWinsUpdated, {
                channelId,
                playerId: winnerId,
                newValue: winner.combatsWon,
            });
        }

        this.emitCombatEndedEvent({
            channelId,
            attackerId,
            defenderId,
            endReason: CombatEndReasonType.PlayerVictory,
            winnerId,
            loserId,
        });
        this.cleanupCombat(channelId, attackerId, defenderId);
    }

    handleEvasionSuccess(channelId: string, attackerId: string, defenderId: string, evadingPlayerId: string): void {
        const loserId = evadingPlayerId;
        const winnerId = evadingPlayerId === attackerId ? defenderId : attackerId;

        this.emitCombatEndedEvent({
            channelId,
            attackerId,
            defenderId,
            endReason: CombatEndReasonType.PlayerEvasion,
            winnerId,
            loserId,
        });
        this.cleanupCombat(channelId, attackerId, defenderId);
    }

    handlePlayerAbandonment(channelId: string, attackerId: string, defenderId: string, abandoningPlayerId: string): void {
        const remainingPlayerId = abandoningPlayerId === attackerId ? defenderId : attackerId;

        this.playerManager.incrementCombatsWon(channelId, remainingPlayerId);

        this.emitCombatEndedEvent({
            channelId,
            attackerId,
            defenderId,
            endReason: CombatEndReasonType.PlayerAbandonment,
            winnerId: remainingPlayerId,
            loserId: abandoningPlayerId,
        });

        this.cleanupCombat(channelId, attackerId, defenderId);
    }

    private emitCombatEndedEvent(params: CombatEndEventParams): void {
        const event: CombatEndedEvent = {
            type: CombatEventType.CombatEnded,
            channelId: params.channelId,
            attackerId: params.attackerId,
            defenderId: params.defenderId,
            endReason: params.endReason,
            winnerId: params.winnerId,
            loserId: params.loserId,
        };

        this.eventBus.emit(CombatEventType.CombatEnded, event);
    }

    private cleanupCombat(channelId: string, attackerId: string, defenderId: string): void {
        this.combatTimerService.cleanupCombatTimers(channelId, attackerId, defenderId);
        this.combatOrchestrator.removeCombat(channelId, attackerId, defenderId);
        this.restartGameTimer(channelId);
    }

    private pauseGameTimer(channelId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (session) {
            this.eventBus.emit(TimerEventType.TimerPaused, {
                channelId,
                timeRemaining: session.state.turnTimeRemaining,
            });
        }
    }

    private restartGameTimer(channelId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (session) {
            this.eventBus.emit(TimerEventType.TimerResumed, {
                channelId,
                timeRemaining: session.state.turnTimeRemaining,
            });
        }
    }

    private handlePlayerDefeat(channelId: string, playerId: string, player: SessionParticipant): void {
        const healthValue = player.maxAttributes[Attribute.Health];

        this.playerManager.updateAttributes(channelId, playerId, {
            [Attribute.Health]: healthValue,
        });

        this.eventBus.emit(PlayerEventType.AttributeUpdated, {
            channelId,
            playerId,
            attributeType: Attribute.Health,
            newValue: healthValue,
        });

        this.playerRespawnService.respawnPlayer(channelId, playerId);
    }
}
