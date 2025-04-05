import { Injectable } from '@angular/core';
import {
    COMBAT_ACTION_HANDLERS,
    DEBUG_MODE_HANDLERS,
    getAbandonmentMessageHandlers,
    getDoorStateHandlers,
    getEvasionMessageHandlers,
    getVictoryMessageHandlers,
    ROLE_MESSAGE_HANDLERS,
} from '@app/constants/journal-message-handlers.constants';
import { JOURNAL_MESSAGES } from '@app/constants/journal-messages.constants';
import {
    AdminRole,
    CombatAbandonmentRole,
    CombatEvasionRole,
    CombatRole,
    CombatVictoryRole,
    DebugModeState,
    PlayerInvolvement,
    PlayerRole,
    TurnStatus,
} from '@app/enums/journal.enum';
import { CombatDataMapperService } from '@app/services/combat-data-mapper/combat-data-mapper.service';
import { GetPlayerNameFn } from '@app/types/journal.type';
import { BoardUpdatedEventDto } from '@common/dtos/board-event.dto';
import {
    CombatActionCompletedEventDto,
    CombatCompletedEventDto,
    CombatEndReasonType,
    CombatInitializedEventDto,
    CombatTurnEventDto,
} from '@common/dtos/combat-event.dto';
import { DoorState } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class JournalMessageHandlersService {
    constructor(private readonly combatDataMapper: CombatDataMapperService) {}

    isPlayerInvolvedInCombat(myPlayerId: string, attackerId: string, defenderId: string): boolean {
        return myPlayerId === attackerId || myPlayerId === defenderId;
    }

    isValidPlayerId(playerId: string | undefined): playerId is string {
        return playerId !== undefined && playerId !== null && playerId !== '';
    }

    getCombatStartMessage(myPlayerId: string, data: CombatInitializedEventDto, getPlayerName: GetPlayerNameFn): string {
        let role: CombatRole = CombatRole.Observer;
        if (data.attackerId === myPlayerId) role = CombatRole.Attacker;
        else if (data.defenderId === myPlayerId) role = CombatRole.Defender;

        return ROLE_MESSAGE_HANDLERS[role](getPlayerName, data.attackerId, data.defenderId);
    }

    getCombatActionMessage(myPlayerId: string, data: CombatActionCompletedEventDto, getPlayerName: GetPlayerNameFn): string {
        let role = CombatRole.Observer;
        if (data.attackerId === myPlayerId) role = CombatRole.Attacker;
        if (data.defenderId === myPlayerId) role = CombatRole.Defender;

        const diceRolls = this.combatDataMapper.mapToDiceRolls(data);

        return COMBAT_ACTION_HANDLERS[data.actionTaken][role](getPlayerName, data.attackerId, data.defenderId, data.isSuccessful, diceRolls);
    }

    getCombatTurnHandler(myPlayerId: string, data: CombatTurnEventDto, getPlayerName: GetPlayerNameFn): () => string {
        const isInvolved = this.isPlayerInvolvedInCombat(myPlayerId, data.attackerId, data.defenderId);
        const involvement = isInvolved ? PlayerInvolvement.Involved : PlayerInvolvement.NotInvolved;

        let status: TurnStatus;
        if (involvement === PlayerInvolvement.Involved) {
            status = data.currentAttackerId === myPlayerId ? TurnStatus.YourTurn : TurnStatus.OpponentTurn;
        } else {
            status = TurnStatus.OtherTurn;
        }

        if (involvement === PlayerInvolvement.Involved) {
            if (status === TurnStatus.YourTurn) {
                return () => JOURNAL_MESSAGES.combatTurn.yourTurn;
            } else {
                return () => JOURNAL_MESSAGES.combatTurn.playerTurn(getPlayerName(data.currentAttackerId));
            }
        } else {
            return () => JOURNAL_MESSAGES.combatStart.betweenPlayers(getPlayerName(data.attackerId), getPlayerName(data.defenderId));
        }
    }

    getCombatVictoryMessage(myPlayerId: string, data: CombatCompletedEventDto, getPlayerName: GetPlayerNameFn): string {
        if (!this.isValidPlayerId(data.winnerId)) {
            return JOURNAL_MESSAGES.combatEnd.generic;
        }

        const isCurrentPlayerWinner = data.winnerId === myPlayerId;
        const isCurrentPlayerLoser = data.loserId === myPlayerId;

        let role: CombatVictoryRole;
        if (isCurrentPlayerWinner) role = CombatVictoryRole.Winner;
        else if (isCurrentPlayerLoser) role = CombatVictoryRole.Loser;
        else role = CombatVictoryRole.Observer;

        const handlers = getVictoryMessageHandlers(getPlayerName);

        if (role === CombatVictoryRole.Winner) {
            return handlers[role];
        } else if (role === CombatVictoryRole.Loser) {
            return handlers[role](data.winnerId);
        } else {
            return handlers[role](data.attackerId, data.defenderId, data.winnerId);
        }
    }

    getCombatEvasionMessage(myPlayerId: string, data: CombatCompletedEventDto, getPlayerName: GetPlayerNameFn): string {
        if (!this.isValidPlayerId(data.attackerId) || !this.isValidPlayerId(data.defenderId)) {
            return JOURNAL_MESSAGES.combatEnd.generic;
        }

        const isCurrentPlayerAttacker = data.attackerId === myPlayerId;
        const isCurrentPlayerDefender = data.defenderId === myPlayerId;
        const evaderId = isCurrentPlayerAttacker ? data.attackerId : data.defenderId;
        const otherPlayerId = isCurrentPlayerAttacker ? data.defenderId : data.attackerId;

        let role: CombatEvasionRole;
        if (!isCurrentPlayerAttacker && !isCurrentPlayerDefender) role = CombatEvasionRole.Observer;
        else role = evaderId === myPlayerId ? CombatEvasionRole.Evader : CombatEvasionRole.Attacker;

        const handlers = getEvasionMessageHandlers(getPlayerName);

        if (role === CombatEvasionRole.Evader) {
            return handlers[role](otherPlayerId);
        } else if (role === CombatEvasionRole.Attacker) {
            return handlers[role](evaderId);
        } else {
            return handlers[role](data.attackerId, data.defenderId, evaderId);
        }
    }

    getCombatAbandonmentMessage(myPlayerId: string, data: CombatCompletedEventDto, getPlayerName: GetPlayerNameFn): string {
        if (!this.isValidPlayerId(data.winnerId) || !this.isValidPlayerId(data.loserId)) {
            return JOURNAL_MESSAGES.combatEnd.generic;
        }

        const isCurrentPlayerWinner = data.winnerId === myPlayerId;
        const isCurrentPlayerLoser = data.loserId === myPlayerId;

        let role: CombatAbandonmentRole;
        if (isCurrentPlayerWinner) role = CombatAbandonmentRole.Abandoned;
        else if (isCurrentPlayerLoser) role = CombatAbandonmentRole.Abandoner;
        else role = CombatAbandonmentRole.Observer;

        const handlers = getAbandonmentMessageHandlers(getPlayerName);

        if (role === CombatAbandonmentRole.Abandoned) {
            return handlers[role](data.loserId);
        } else if (role === CombatAbandonmentRole.Abandoner) {
            return handlers[role](data.winnerId);
        } else {
            return handlers[role](data.attackerId, data.defenderId, data.loserId);
        }
    }

    getDoorStateChangeMessage(myPlayerId: string, data: BoardUpdatedEventDto, getPlayerName: GetPlayerNameFn): string {
        const doorState = data.targetElement.doorState;
        if (!doorState) return '';

        const isCurrentPlayer = data.playerId === myPlayerId;

        let role: PlayerRole;
        if (isCurrentPlayer) {
            role = doorState === DoorState.Open ? PlayerRole.OpeningDoor : PlayerRole.ClosingDoor;
        } else {
            role = data.playerId ? PlayerRole.Target : PlayerRole.Initiator;
        }

        const handlers = getDoorStateHandlers(getPlayerName, data.playerId);
        return handlers[doorState]?.[role];
    }

    getDebugModeChangeMessage(myPlayerId: string, adminId: string, enabled: boolean): string {
        const isCurrentPlayerAdmin = myPlayerId === adminId;
        const adminRole = isCurrentPlayerAdmin ? AdminRole.Admin : AdminRole.Observer;
        const debugModeState = enabled ? DebugModeState.Enabled : DebugModeState.Disabled;

        return DEBUG_MODE_HANDLERS[debugModeState][adminRole];
    }

    getTurnChangeMessage(myPlayerId: string, currentPlayerId: string, getPlayerName: GetPlayerNameFn): string {
        if (currentPlayerId === myPlayerId) {
            return JOURNAL_MESSAGES.turn.yourTurn;
        } else {
            return JOURNAL_MESSAGES.turn.playerTurn(getPlayerName(currentPlayerId));
        }
    }

    getCombatEndMessage(myPlayerId: string, data: CombatCompletedEventDto, getPlayerName: GetPlayerNameFn): string {
        const messageHandlers: Record<CombatEndReasonType, () => string> = {
            [CombatEndReasonType.PlayerVictory]: () => this.getCombatVictoryMessage(myPlayerId, data, getPlayerName),
            [CombatEndReasonType.PlayerEvasion]: () => this.getCombatEvasionMessage(myPlayerId, data, getPlayerName),
            [CombatEndReasonType.PlayerAbandonment]: () => this.getCombatAbandonmentMessage(myPlayerId, data, getPlayerName),
        };

        return messageHandlers[data.endReason]();
    }
}
