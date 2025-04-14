import { DEFAULT_DICE_SIDES, ENHANCED_DICE_SIDES, ICE_TILE_PENALTY } from '@app/modules/live-session/constants/combat.constants';
import { AttackCalculationParams, AttackResult, AttackRollResult, DiceRollResult } from '@app/modules/live-session/interfaces/combat.interfaces';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { GridPositionService } from '@app/modules/live-session/services/grid-position/grid-position.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { TileType } from '@common/enums/tile.enum';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CombatCalculationService {
    constructor(
        private readonly gridPositionService: GridPositionService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    calculateAttack(attacker: SessionParticipant, defender: SessionParticipant, channelId: string): AttackResult {
        return this.processAttackCalculation({
            attacker,
            defender,
            channelId,
        });
    }

    determineFirstAttacker(player1: SessionParticipant, player2: SessionParticipant, initialAttackerId: string): string {
        const player1Speed = player1.maxAttributes[Attribute.Speed];
        const player2Speed = player2.maxAttributes[Attribute.Speed];

        if (player1Speed > player2Speed) {
            return player1.id;
        } else if (player2Speed > player1Speed) {
            return player2.id;
        }

        return initialAttackerId;
    }

    private processAttackCalculation(params: AttackCalculationParams): AttackResult {
        const { attacker, defender, channelId } = params;

        const rollResult = this.performAttackRolls(attacker, defender, channelId);
        const { attackerTotal, defenderTotal, attackerRoll, defenderRoll } = rollResult;

        const difference = attackerTotal - defenderTotal;
        const isSuccessful = difference > 0;

        const damage = this.calculateDamage(isSuccessful, difference, defender);

        return {
            isSuccessful,
            damage,
            attackerRoll,
            defenderRoll,
            attackerTotal,
            defenderTotal,
        };
    }

    private performAttackRolls(attacker: SessionParticipant, defender: SessionParticipant, channelId: string): AttackRollResult {
        const attackValue = attacker.maxAttributes[Attribute.Attack];
        const defenseValue = defender.maxAttributes[Attribute.Defense];

        const attackerTerrainEffect = this.calculateTerrainEffect(attacker, channelId, Attribute.Attack);
        const defenderTerrainEffect = this.calculateTerrainEffect(defender, channelId, Attribute.Defense);

        const attackerDiceSides = this.getDiceSidesForAttribute(Attribute.Attack);
        const defenderDiceSides = this.getDiceSidesForAttribute(Attribute.Defense);

        const attackerRoll = this.rollDiceWithDebugCheck(attackerDiceSides, Attribute.Attack, channelId);
        const defenderRoll = this.rollDiceWithDebugCheck(defenderDiceSides, Attribute.Defense, channelId);

        const attackerTotal = attackValue + attackerRoll.value + attackerTerrainEffect;
        const defenderTotal = defenseValue + defenderRoll.value + defenderTerrainEffect;

        return {
            attackerTotal,
            defenderTotal,
            attackerRoll,
            defenderRoll,
        };
    }

    private calculateDamage(isSuccessful: boolean, difference: number, defender: SessionParticipant): number {
        if (!isSuccessful) {
            return 0;
        }

        const damage = difference;
        const remainingHealth = defender.attributes[Attribute.Health];

        return Math.min(damage, remainingHealth);
    }

    private calculateTerrainEffect(player: SessionParticipant, channelId: string, attribute: Attribute): number {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session?.worldMap) {
            return 0;
        }

        const tile = this.gridPositionService.getTileAt(player.position, session.worldMap.terrain);
        const isIceTile = tile && tile.type === TileType.Ice;
        const isAttackOrDefense = attribute === Attribute.Attack || attribute === Attribute.Defense;

        return isIceTile && isAttackOrDefense ? ICE_TILE_PENALTY : 0;
    }

    private getDiceSidesForAttribute(attribute: Attribute): number {
        return attribute === Attribute.Attack || attribute === Attribute.Defense ? ENHANCED_DICE_SIDES : DEFAULT_DICE_SIDES;
    }

    private rollDiceWithDebugCheck(sides: number, attribute: Attribute, channelId: string): DiceRollResult {
        const session = this.sessionOrchestrator.getSession(channelId);

        if (session?.state.debugModeEnabled) {
            if (attribute === Attribute.Attack) {
                return {
                    value: sides,
                    sides,
                };
            } else if (attribute === Attribute.Defense) {
                return {
                    value: 1,
                    sides,
                };
            }
        }

        return this.rollDice(sides);
    }

    private rollDice(sides: number = DEFAULT_DICE_SIDES): DiceRollResult {
        return {
            value: Math.floor(Math.random() * sides) + 1,
            sides,
        };
    }
}
