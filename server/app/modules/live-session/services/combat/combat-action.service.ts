import { CombatEventType, PlayerEventType } from '@app/modules/live-session/events/event-types';
import { CombatCalculationService } from '@app/modules/live-session/services/combat/combat-calculation.service';
import { CombatManager } from '@app/modules/live-session/services/combat/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { CombatActionType } from '@common/dtos/combat-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Inject, Injectable, Logger } from '@nestjs/common';

const EVASION_SUCCESS_CHANCE = 0.3;

@Injectable()
export class CombatActionService {
    private readonly logger = new Logger(CombatActionService.name);

    constructor(
        @Inject(EventBusService) private readonly eventBus: EventBusService,
        @Inject(CombatOrchestratorService) private readonly combatOrchestrator: CombatOrchestratorService,
        @Inject(PlayerManager) private readonly playerManager: PlayerManager,
        @Inject(CombatCalculationService) private readonly combatCalculation: CombatCalculationService,
        @Inject(CombatManager) private readonly combatManager: CombatManager,
    ) {}

    attack(channelId: string, attackerId: string, actionType: CombatActionType = CombatActionType.Manual): void {
        const combat = this.combatOrchestrator.getPlayerCombat(channelId, attackerId);
        if (!combat) {
            return;
        }

        const defenderId = combat.attackerId === attackerId ? combat.defenderId : combat.attackerId;

        const attacker = this.playerManager.getPlayer(channelId, attackerId);
        const defender = this.playerManager.getPlayer(channelId, defenderId);

        if (!attacker || !defender) {
            return;
        }

        if (actionType === CombatActionType.Manual) {
            this.combatManager.updateHasPerformedAction(channelId, combat.attackerId, combat.defenderId, true);
        }

        this.logger.log(`${actionType === CombatActionType.Automatic ? 'Automatic' : 'Manual'} attack from ${attackerId} to ${defenderId}`);

        const attackResult = this.combatCalculation.calculateAttack(attacker, defender, channelId);

        if (attackResult.isSuccessful) {
            this.updatePlayerHealth(channelId, defenderId, -attackResult.damage);

            this.eventBus.emit(CombatEventType.AttackSuccess, {
                channelId,
                attackerId,
                defenderId,
                actionType,
                attackerRoll: attackResult.attackerRoll,
                defenderRoll: attackResult.defenderRoll,
                attackerTotal: attackResult.attackerTotal,
                defenderTotal: attackResult.defenderTotal,
            });
        } else {
            this.eventBus.emit(CombatEventType.AttackMiss, {
                channelId,
                attackerId,
                defenderId,
                actionType,
                attackerRoll: attackResult.attackerRoll,
                defenderRoll: attackResult.defenderRoll,
                attackerTotal: attackResult.attackerTotal,
                defenderTotal: attackResult.defenderTotal,
            });
        }
    }

    evade(channelId: string, playerId: string): void {
        const combat = this.combatOrchestrator.getPlayerCombat(channelId, playerId);
        if (!combat) {
            return;
        }

        this.combatManager.updateHasPerformedAction(channelId, combat.attackerId, combat.defenderId, true);

        this.combatManager.decrementEvasionAttempts(channelId, combat.attackerId, combat.defenderId, playerId);

        const isSuccessful = Math.random() < EVASION_SUCCESS_CHANCE;

        if (isSuccessful) {
            this.eventBus.emit(CombatEventType.EvasionSuccess, {
                channelId,
                playerId,
                attackerId: combat.attackerId,
                defenderId: combat.defenderId,
                actionType: CombatActionType.Manual,
            });
        } else {
            this.eventBus.emit(CombatEventType.EvasionFailure, {
                channelId,
                playerId,
                attackerId: combat.attackerId,
                defenderId: combat.defenderId,
                actionType: CombatActionType.Manual,
            });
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
