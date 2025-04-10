import { EVASION_SUCCESS_CHANCE } from '@app/modules/live-session/constants/combat.constants';
import { CombatEventType, PlayerEventType } from '@app/modules/live-session/events/event-types';
import { CombatData, CombatEventData, EvasionEventData, HandleAttackResultParams } from '@app/modules/live-session/interfaces/combat.interfaces';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { CombatCalculationService } from '@app/modules/live-session/services/combat-calculation/combat-calculation.service';
import { CombatManager } from '@app/modules/live-session/services/combat-manager/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { CombatActionType } from '@common/dtos/combat-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class CombatActionService {
    constructor(
        @Inject(EventBusService) private readonly eventBus: EventBusService,
        @Inject(CombatOrchestratorService) private readonly combatOrchestrator: CombatOrchestratorService,
        @Inject(PlayerManager) private readonly playerManager: PlayerManager,
        @Inject(CombatCalculationService) private readonly combatCalculation: CombatCalculationService,
        @Inject(CombatManager) private readonly combatManager: CombatManager,
    ) {}

    attack(channelId: string, attackerId: string, actionType: CombatActionType = CombatActionType.Manual): void {
        const combatData = this.retrieveCombatData(channelId, attackerId);
        if (!combatData) {
            return;
        }

        const { combat, attacker, defender, defenderId } = combatData;

        if (actionType === CombatActionType.Manual) {
            this.combatManager.updateHasPerformedAction(channelId, combat.attackerId, combat.defenderId, true);
        }

        const attackResult = this.combatCalculation.calculateAttack(attacker, defender, channelId);
        this.handleAttackResult({
            channelId,
            attackerId,
            defenderId,
            actionType,
            attackResult,
        });
    }

    evade(channelId: string, playerId: string): void {
        const combat = this.combatOrchestrator.getPlayerCombat(channelId, playerId);
        if (!combat) {
            return;
        }

        this.prepareEvasionAttempt(channelId, combat, playerId);
        this.processEvasionResult(channelId, playerId, combat);
    }

    private prepareEvasionAttempt(channelId: string, combat: CombatState, playerId: string): void {
        this.combatManager.updateHasPerformedAction(channelId, combat.attackerId, combat.defenderId, true);
        this.combatManager.decrementEvasionAttempts(channelId, combat.attackerId, combat.defenderId, playerId);
    }

    private processEvasionResult(channelId: string, playerId: string, combat: CombatState): void {
        const isSuccessful = Math.random() < EVASION_SUCCESS_CHANCE;
        const eventData: EvasionEventData = {
            channelId,
            playerId,
            attackerId: combat.attackerId,
            defenderId: combat.defenderId,
            actionType: CombatActionType.Manual,
        };

        if (isSuccessful) {
            this.eventBus.emit(CombatEventType.EvasionSuccess, eventData);
        } else {
            this.eventBus.emit(CombatEventType.EvasionFailure, eventData);
        }
    }

    private retrieveCombatData(channelId: string, attackerId: string): CombatData | null {
        const combat = this.combatOrchestrator.getPlayerCombat(channelId, attackerId);
        if (!combat) {
            return null;
        }

        const defenderId = combat.attackerId === attackerId ? combat.defenderId : combat.attackerId;

        const attacker = this.playerManager.getPlayer(channelId, attackerId);
        const defender = this.playerManager.getPlayer(channelId, defenderId);

        if (!attacker || !defender) {
            return null;
        }

        return { combat, attacker, defender, defenderId };
    }

    private handleAttackResult(params: HandleAttackResultParams): void {
        const { channelId, attackerId, defenderId, actionType, attackResult } = params;

        const eventData: CombatEventData = {
            channelId,
            attackerId,
            defenderId,
            actionType,
            attackerRoll: attackResult.attackerRoll,
            defenderRoll: attackResult.defenderRoll,
            attackerTotal: attackResult.attackerTotal,
            defenderTotal: attackResult.defenderTotal,
        };

        if (attackResult.isSuccessful) {
            this.updatePlayerHealth(channelId, defenderId, -attackResult.damage);
            this.eventBus.emit(CombatEventType.AttackSuccess, eventData);
        } else {
            this.eventBus.emit(CombatEventType.AttackMiss, eventData);
        }
    }

    private updatePlayerHealth(channelId: string, playerId: string, change: number): void {
        this.playerManager.updateAttributes(channelId, playerId, {
            [Attribute.Health]: change,
        });

        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) return;

        this.eventBus.emit(PlayerEventType.AttributeUpdated, {
            channelId,
            playerId,
            attributeType: Attribute.Health,
            newValue: player.attributes[Attribute.Health],
        });
    }
}
