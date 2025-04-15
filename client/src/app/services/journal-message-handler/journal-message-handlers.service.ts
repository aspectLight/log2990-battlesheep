import { inject, Injectable } from '@angular/core';
import { UNKNOWN_PLAYER_NAME } from '@app/constants/chat.constants';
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
import { BaseParticipant } from '@app/interfaces/player/participant.interface';
import { BasePlayerState } from '@app/interfaces/player/player-state.interface';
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
    private readonly combatDataMapper = inject(CombatDataMapperService);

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

    getGameEndMessage(
        myPlayerId: string,
        winnerId: string,
        allPlayers: (BasePlayerState & BaseParticipant)[],
        getPlayerName: GetPlayerNameFn,
    ): string {
        const isCurrentPlayerWinner = winnerId === myPlayerId;

        const activePlayers = allPlayers.filter((player) => !player.hasAbandoned && player.id !== winnerId);

        const defeatedPlayersNames = activePlayers.map((player) => getPlayerName(player.id)).filter((name) => name !== UNKNOWN_PLAYER_NAME);

        const defeatedPlayersText = this.formatPlayerList(defeatedPlayersNames);

        if (isCurrentPlayerWinner) {
            return defeatedPlayersNames.length > 0 ? JOURNAL_MESSAGES.gameEnd.youWonAgainst(defeatedPlayersText) : JOURNAL_MESSAGES.gameEnd.youWon;
        } else {
            const winnerName = getPlayerName(winnerId);

            if (activePlayers.some((player) => player.id === myPlayerId)) {
                return JOURNAL_MESSAGES.gameEnd.youLostTo(winnerName);
            } else {
                return defeatedPlayersNames.length > 0
                    ? JOURNAL_MESSAGES.gameEnd.playerWonAgainst(winnerName, defeatedPlayersText)
                    : JOURNAL_MESSAGES.gameEnd.playerWon(winnerName);
            }
        }
    }

    private getCombatEvasionMessage(myPlayerId: string, data: CombatCompletedEventDto, getPlayerName: GetPlayerNameFn): string {
        if (!this.isValidPlayerId(data.winnerId) || !this.isValidPlayerId(data.loserId)) {
            return JOURNAL_MESSAGES.combatEnd.generic;
        }

        const evaderId = data.loserId;
        const otherPlayerId = data.winnerId;

        let role: CombatEvasionRole;
        if (myPlayerId === evaderId) {
            role = CombatEvasionRole.Evader;
        } else if (myPlayerId === otherPlayerId) {
            role = CombatEvasionRole.Attacker;
        } else {
            role = CombatEvasionRole.Observer;
        }

        const handlers = getEvasionMessageHandlers(getPlayerName);

        if (role === CombatEvasionRole.Evader) {
            return handlers[role](otherPlayerId);
        } else if (role === CombatEvasionRole.Attacker) {
            return handlers[role](evaderId);
        } else {
            return handlers[role](otherPlayerId, evaderId, evaderId);
        }
    }

    private getCombatAbandonmentMessage(myPlayerId: string, data: CombatCompletedEventDto, getPlayerName: GetPlayerNameFn): string {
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
            if (!this.isValidPlayerId(data.attackerId) || !this.isValidPlayerId(data.defenderId)) {
                return JOURNAL_MESSAGES.combatEnd.playerAbandoned(
                    getPlayerName(data.winnerId),
                    getPlayerName(data.loserId),
                    getPlayerName(data.loserId),
                );
            }
            return handlers[role](data.attackerId, data.defenderId, data.loserId);
        }
    }

    private getCombatVictoryMessage(myPlayerId: string, data: CombatCompletedEventDto, getPlayerName: GetPlayerNameFn): string {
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
            const player1 = this.isValidPlayerId(data.attackerId) ? data.attackerId : data.winnerId;
            const player2 = this.isValidPlayerId(data.defenderId) ? data.defenderId : data.loserId ?? data.winnerId;
            return handlers[role](player1, player2, data.winnerId);
        }
    }

    private formatPlayerList(playerNames: string[]): string {
        if (playerNames.length === 0) return '';
        if (playerNames.length === 1) return playerNames[0];

        const lastPlayer = playerNames.pop();
        return `${playerNames.join(', ')} et ${lastPlayer}`;
    }

    private isValidPlayerId(playerId: string | undefined): playerId is string {
        return playerId !== undefined && playerId !== null && playerId !== '';
    }

    private isPlayerInvolvedInCombat(myPlayerId: string, attackerId: string, defenderId: string): boolean {
        return myPlayerId === attackerId || myPlayerId === defenderId;
    }
}
