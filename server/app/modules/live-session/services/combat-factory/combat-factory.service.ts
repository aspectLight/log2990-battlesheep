import { DEFAULT_TURN_DURATION, DICE_SIDES, MAX_EVASION_ATTEMPTS } from '@app/modules/live-session/constants/combat.constants';
import { CombatParticipants, CreateCombatParams } from '@app/modules/live-session/interfaces/combat.interfaces';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class CombatFactory {
    @Inject(PlayerManager)
    private readonly playerManager: PlayerManager;

    createCombat(attackerId: string, defenderId: string, channelId: string): CombatState | null {
        return this.createCombatFromParams({
            attackerId,
            defenderId,
            channelId,
        });
    }

    private createCombatFromParams(params: CreateCombatParams): CombatState | null {
        const { attackerId, defenderId, channelId } = params;
        const participants = this.validateAndGetParticipants(channelId, attackerId, defenderId);
        return !participants ? null : this.configureCombatState(attackerId, defenderId, channelId, participants);
    }

    private validateAndGetParticipants(channelId: string, attackerId: string, defenderId: string): CombatParticipants | null {
        const attacker = this.playerManager.getPlayer(channelId, attackerId);
        const defender = this.playerManager.getPlayer(channelId, defenderId);

        if (!attacker || !defender) {
            return null;
        } else {
            const firstAttackerId = this.determineFirstAttacker(attacker, defender);

            return {
                attacker,
                defender,
                firstAttackerId,
            };
        }
    }

    private configureCombatState(attackerId: string, defenderId: string, channelId: string, participants: CombatParticipants): CombatState {
        const turnDuration = DEFAULT_TURN_DURATION;
        const turnTimeRemaining = Math.max(0, turnDuration - 1);

        return {
            attackerId,
            defenderId,
            channelId,
            evasionAttemptsLeft: {
                [attackerId]: MAX_EVASION_ATTEMPTS,
                [defenderId]: MAX_EVASION_ATTEMPTS,
            },
            combatTurn: {
                currentAttackerId: participants.firstAttackerId,
                turnDuration,
                turnTimeRemaining,
            },
        };
    }

    private determineFirstAttacker(attacker: SessionParticipant, defender: SessionParticipant): string {
        const attackerSpeed = attacker.attributes[Attribute.Speed];
        const defenderSpeed = defender.attributes[Attribute.Speed];

        return attackerSpeed >= defenderSpeed ? attacker.id : defender.id;
    }

    private rollDice(): number {
        return Math.floor(Math.random() * DICE_SIDES) + 1;
    }
}
