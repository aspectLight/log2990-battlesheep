import { DEFAULT_TURN_DURATION, DICE_SIDES, MAX_EVASION_ATTEMPTS } from '@app/modules/live-session/constants/combat.constants';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class CombatFactory {
    @Inject(PlayerManager)
    private readonly playerManager: PlayerManager;

    createCombat(attackerId: string, defenderId: string, channelId: string): CombatState | null {
        const attackerPlayer = this.playerManager.getPlayer(channelId, attackerId);
        const defenderPlayer = this.playerManager.getPlayer(channelId, defenderId);

        if (!attackerPlayer || !defenderPlayer) {
            return null;
        }

        const firstAttackerId = this.determineFirstAttacker(attackerPlayer, defenderPlayer);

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
                currentAttackerId: firstAttackerId,
                turnDuration,
                turnTimeRemaining,
            },
        };
    }

    private determineFirstAttacker(attacker: SessionParticipant, defender: SessionParticipant): string {
        const attackerRoll = this.rollDice();
        const defenderRoll = this.rollDice();
        return attackerRoll >= defenderRoll ? attacker.id : defender.id;
    }

    private rollDice(): number {
        return Math.floor(Math.random() * DICE_SIDES) + 1;
    }
}
