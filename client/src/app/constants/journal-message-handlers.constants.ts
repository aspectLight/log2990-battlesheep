import { JOURNAL_MESSAGES } from '@app/constants/journal-messages.constants';
import {
    AdminRole,
    CombatAbandonmentRole,
    CombatEvasionRole,
    CombatRole,
    CombatVictoryRole,
    DebugModeState,
    PlayerRole,
} from '@app/enums/journal.enum';
import {
    AbandonmentMessageHandlersFn,
    CombatActionHandlersType,
    DoorStateHandlersFn,
    EvasionMessageHandlersFn,
    RoleMessageHandlersType,
    VictoryMessageHandlersFn,
} from '@app/types/journal.type';
import { CombatAction } from '@common/dtos/combat-event.dto';
import { DoorState } from '@common/enums/tile.enum';

export const ROLE_MESSAGE_HANDLERS: RoleMessageHandlersType = {
    [CombatRole.Attacker]: (getPlayerName, _, defenderId) => JOURNAL_MESSAGES.combatStart.youInitiated(getPlayerName(defenderId)),
    [CombatRole.Defender]: (getPlayerName, attackerId) => JOURNAL_MESSAGES.combatStart.againstYou(getPlayerName(attackerId)),
    [CombatRole.Observer]: (getPlayerName, attackerId, defenderId) =>
        JOURNAL_MESSAGES.combatStart.betweenPlayers(getPlayerName(attackerId), getPlayerName(defenderId)),
};

export const COMBAT_ACTION_HANDLERS: CombatActionHandlersType = {
    [CombatAction.Attack]: {
        [CombatRole.Attacker]: (getPlayerName, _, defenderId, isSuccess, diceRolls) => {
            const combatData = {
                attackBase: diceRolls.attackerBase,
                attackRoll: diceRolls.attackerRoll,
                attackSides: diceRolls.attackerSides,
                defenseBase: diceRolls.defenderBase,
                defenseRoll: diceRolls.defenderRoll,
                defenseSides: diceRolls.defenderSides,
            };

            return isSuccess
                ? JOURNAL_MESSAGES.attack.youSucceeded(getPlayerName(defenderId), combatData)
                : JOURNAL_MESSAGES.attack.youFailed(getPlayerName(defenderId), combatData);
        },
        [CombatRole.Defender]: (getPlayerName, attackerId, _, isSuccess, diceRolls) => {
            const combatData = {
                attackBase: diceRolls.attackerBase,
                attackRoll: diceRolls.attackerRoll,
                attackSides: diceRolls.attackerSides,
                defenseBase: diceRolls.defenderBase,
                defenseRoll: diceRolls.defenderRoll,
                defenseSides: diceRolls.defenderSides,
            };

            return isSuccess
                ? JOURNAL_MESSAGES.attack.againstYouSucceeded(getPlayerName(attackerId), combatData)
                : JOURNAL_MESSAGES.attack.againstYouFailed(getPlayerName(attackerId), combatData);
        },
        [CombatRole.Observer]: (getPlayerName, attackerId, defenderId, isSuccess, diceRolls) => {
            const combatData = {
                attackBase: diceRolls.attackerBase,
                attackRoll: diceRolls.attackerRoll,
                attackSides: diceRolls.attackerSides,
                defenseBase: diceRolls.defenderBase,
                defenseRoll: diceRolls.defenderRoll,
                defenseSides: diceRolls.defenderSides,
            };

            return isSuccess
                ? JOURNAL_MESSAGES.attack.playerSucceeded(getPlayerName(attackerId), getPlayerName(defenderId), combatData)
                : JOURNAL_MESSAGES.attack.playerFailed(getPlayerName(attackerId), getPlayerName(defenderId), combatData);
        },
    },
    [CombatAction.Evade]: {
        [CombatRole.Attacker]: (getPlayerName, _, defenderId, isSuccess) =>
            isSuccess
                ? JOURNAL_MESSAGES.evasion.youSucceeded(getPlayerName(defenderId))
                : JOURNAL_MESSAGES.evasion.youFailed(getPlayerName(defenderId)),
        [CombatRole.Defender]: (getPlayerName, attackerId, _, isSuccess) =>
            isSuccess
                ? JOURNAL_MESSAGES.evasion.againstYouSucceeded(getPlayerName(attackerId))
                : JOURNAL_MESSAGES.evasion.againstYouFailed(getPlayerName(attackerId)),
        [CombatRole.Observer]: (getPlayerName, attackerId, defenderId, isSuccess) =>
            isSuccess
                ? JOURNAL_MESSAGES.evasion.playerSucceeded(getPlayerName(attackerId), getPlayerName(defenderId))
                : JOURNAL_MESSAGES.evasion.playerFailed(getPlayerName(attackerId), getPlayerName(defenderId)),
    },
};

export const getVictoryMessageHandlers: VictoryMessageHandlersFn = (getPlayerName) => ({
    [CombatVictoryRole.Winner]: JOURNAL_MESSAGES.combatEnd.youWon,
    [CombatVictoryRole.Loser]: (winnerId: string) => JOURNAL_MESSAGES.combatEnd.youLost(getPlayerName(winnerId)),
    [CombatVictoryRole.Observer]: (attackerId: string, defenderId: string, winnerId: string) =>
        JOURNAL_MESSAGES.combatEnd.betweenPlayersWithWinner(getPlayerName(attackerId), getPlayerName(defenderId), getPlayerName(winnerId)),
});

export const getEvasionMessageHandlers: EvasionMessageHandlersFn = (getPlayerName) => ({
    [CombatEvasionRole.Evader]: (otherPlayerId: string) => JOURNAL_MESSAGES.combatEnd.youEvaded(getPlayerName(otherPlayerId)),
    [CombatEvasionRole.Attacker]: (evaderId: string) => JOURNAL_MESSAGES.combatEnd.opponentEvaded(getPlayerName(evaderId)),
    [CombatEvasionRole.Observer]: (attackerId: string, defenderId: string, evaderId: string) =>
        JOURNAL_MESSAGES.combatEnd.playerEvaded(getPlayerName(attackerId), getPlayerName(defenderId), getPlayerName(evaderId)),
});

export const getAbandonmentMessageHandlers: AbandonmentMessageHandlersFn = (getPlayerName) => ({
    [CombatAbandonmentRole.Abandoned]: (loserId: string) => JOURNAL_MESSAGES.combatEnd.opponentAbandoned(getPlayerName(loserId)),
    [CombatAbandonmentRole.Abandoner]: (winnerId: string) => JOURNAL_MESSAGES.combatEnd.youAbandoned(getPlayerName(winnerId)),
    [CombatAbandonmentRole.Observer]: (attackerId: string, defenderId: string, loserId: string) =>
        JOURNAL_MESSAGES.combatEnd.playerAbandoned(getPlayerName(attackerId), getPlayerName(defenderId), getPlayerName(loserId)),
});

export const getDoorStateHandlers: DoorStateHandlersFn = (getPlayerName, playerId) => ({
    [DoorState.Open]: {
        [PlayerRole.OpeningDoor]: JOURNAL_MESSAGES.door.youOpened,
        [PlayerRole.Target]: playerId ? JOURNAL_MESSAGES.door.playerOpened(getPlayerName(playerId)) : JOURNAL_MESSAGES.door.opened,
        [PlayerRole.Initiator]: JOURNAL_MESSAGES.door.opened,
    },
    [DoorState.Closed]: {
        [PlayerRole.ClosingDoor]: JOURNAL_MESSAGES.door.youClosed,
        [PlayerRole.Target]: playerId ? JOURNAL_MESSAGES.door.playerClosed(getPlayerName(playerId)) : JOURNAL_MESSAGES.door.closed,
        [PlayerRole.Initiator]: JOURNAL_MESSAGES.door.closed,
    },
});

export const DEBUG_MODE_HANDLERS: Record<DebugModeState, Record<AdminRole, string>> = {
    [DebugModeState.Enabled]: {
        [AdminRole.Admin]: JOURNAL_MESSAGES.debugMode.youEnabled,
        [AdminRole.Observer]: JOURNAL_MESSAGES.debugMode.adminEnabled,
    },
    [DebugModeState.Disabled]: {
        [AdminRole.Admin]: JOURNAL_MESSAGES.debugMode.youDisabled,
        [AdminRole.Observer]: JOURNAL_MESSAGES.debugMode.adminDisabled,
    },
};
