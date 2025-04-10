import { CombatRole } from '@app/enums/journal.enum';
import { DiceRolls } from '@app/interfaces/combat/dice.interface';
import { AbandonmentMessageHandlers, EvasionMessageHandlers, VictoryMessageHandlers } from '@app/interfaces/communication/message-handlers.interface';
import { Player } from '@app/interfaces/player/player-state.interface';

import { CombatAction } from '@common/dtos/combat-event.dto';

export type GetPlayerNameFn = (id: string) => string;

export type CombatActionMessageHandler = (
    getPlayerName: GetPlayerNameFn,
    attackerId: string,
    defenderId: string,
    isSuccess: boolean,
    diceRolls: DiceRolls,
) => string;

export type RoleMessageHandlersType = Record<CombatRole, (getPlayerName: GetPlayerNameFn, attackerId: string, defenderId: string) => string>;

export type CombatActionHandlersType = Record<CombatAction, Record<CombatRole, CombatActionMessageHandler>>;

export type VictoryMessageHandlersFn = (getPlayerName: GetPlayerNameFn) => VictoryMessageHandlers;

export type EvasionMessageHandlersFn = (getPlayerName: GetPlayerNameFn) => EvasionMessageHandlers;

export type AbandonmentMessageHandlersFn = (getPlayerName: GetPlayerNameFn) => AbandonmentMessageHandlers;

export type DoorStateHandlersFn = (getPlayerName: GetPlayerNameFn, playerId?: string) => Record<string, Record<string, string>>;

export type DebugModeHandlersType = Record<string, Record<string, string>>;

export type PlayerToStringFn = (playerId: string) => string;

export type ObserverMessageHandler = (attackerId: string, defenderId: string, targetId: string) => string;

export type MessageHandler = () => string;

export type PlayerUpdateFunction = (player: Player) => Player;
export type PlayerPostUpdateFunction = (player: Player) => boolean;
