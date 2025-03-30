import { CombatEventType, PlayerEventType } from '@app/modules/live-session/events/event-types';
import { CombatCalculationService } from '@app/modules/live-session/services/combat/combat-calculation.service';
import { CombatManager } from '@app/modules/live-session/services/combat/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Inject, Injectable, Logger } from '@nestjs/common';

const EVASION_SUCCESS_CHANCE = 0.3;

@Injectable()
export class CombatActionService {
    private readonly logger: Logger = new Logger(CombatActionService.name);

    constructor(
        @Inject(PlayerManager) private readonly playerManager: PlayerManager,
        @Inject(CombatCalculationService) private readonly combatCalculation: CombatCalculationService,
        @Inject(CombatOrchestratorService) private readonly combatOrchestrator: CombatOrchestratorService,
        @Inject(CombatManager) private readonly combatManager: CombatManager,
        @Inject(EventBusService) private readonly eventBus: EventBusService,
    ) {}

    attack(channelId: string, attackerId: string): void {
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

        const attackResult = this.combatCalculation.calculateAttack(attacker, defender, channelId);

        if (attackResult.isSuccessful) {
            this.updatePlayerHealth(channelId, defenderId, -attackResult.damage);

            this.eventBus.emit(CombatEventType.AttackSuccess, {
                channelId,
                attackerId,
                defenderId,
            });
        } else {
            this.eventBus.emit(CombatEventType.AttackMiss, {
                channelId,
                attackerId,
                defenderId,
            });
        }
    }

    evade(channelId: string, playerId: string): void {
        const combat = this.combatOrchestrator.getPlayerCombat(channelId, playerId);
        if (!combat) {
            return;
        }

        this.combatManager.decrementEvasionAttempts(channelId, combat.attackerId, combat.defenderId, playerId);

        const isSuccessful = Math.random() < EVASION_SUCCESS_CHANCE;

        if (isSuccessful) {
            this.eventBus.emit(CombatEventType.EvasionSuccess, {
                channelId,
                playerId,
                attackerId: combat.attackerId,
                defenderId: combat.defenderId,
            });
        } else {
            this.eventBus.emit(CombatEventType.EvasionFailure, {
                channelId,
                playerId,
                attackerId: combat.attackerId,
                defenderId: combat.defenderId,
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
