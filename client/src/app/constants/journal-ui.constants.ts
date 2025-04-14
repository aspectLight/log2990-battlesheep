import { JournalEventType } from '@app/enums/journal.enum';

export const JOURNAL_ENTRY_ICON_MAP: Record<JournalEventType, string> = {
    [JournalEventType.NewTurn]: 'fa fa-hourglass-half',
    [JournalEventType.FightStart]: 'fa fa-crosshairs',
    [JournalEventType.FightEnd]: 'fa fa-handshake-o',
    [JournalEventType.FightWinner]: 'fa fa-trophy',
    [JournalEventType.DoorOpened]: 'fa fa-unlock',
    [JournalEventType.DoorClosed]: 'fa fa-lock',
    [JournalEventType.DebugModeOn]: 'fa fa-bug',
    [JournalEventType.DebugModeOff]: 'fa fa-eye-slash',
    [JournalEventType.PlayerQuit]: 'fa fa-sign-out',
    [JournalEventType.GameEnd]: 'fa fa-flag-checkered',
    [JournalEventType.Attack]: 'fa fa-gavel',
    [JournalEventType.AttackResult]: 'fa fa-bolt',
    [JournalEventType.EvasionAttempt]: 'fa fa-shield',
    [JournalEventType.ItemPickup]: 'fa fa-hand-rock-o',
    [JournalEventType.InventoryFull]: 'fa fa-suitcase',
    [JournalEventType.ItemSwapped]: 'fa fa-exchange',
};

export const JOURNAL_ENTRY_CLASS_MAP: Record<JournalEventType, string> = {
    [JournalEventType.NewTurn]: 'turn-entry',
    [JournalEventType.FightStart]: 'fight-start-entry',
    [JournalEventType.FightEnd]: 'fight-end-entry',
    [JournalEventType.FightWinner]: 'fight-winner-entry',
    [JournalEventType.DoorOpened]: 'door-opened-entry',
    [JournalEventType.DoorClosed]: 'door-closed-entry',
    [JournalEventType.DebugModeOn]: 'debug-mode-on-entry',
    [JournalEventType.DebugModeOff]: 'debug-mode-off-entry',
    [JournalEventType.PlayerQuit]: 'player-quit-entry',
    [JournalEventType.GameEnd]: 'game-end-entry',
    [JournalEventType.Attack]: 'attack-entry',
    [JournalEventType.AttackResult]: 'attack-result-entry',
    [JournalEventType.EvasionAttempt]: 'evasion-attempt-entry',
    [JournalEventType.ItemPickup]: 'item-pickup-entry',
    [JournalEventType.InventoryFull]: 'inventory-full-entry',
    [JournalEventType.ItemSwapped]: 'item-swapped-entry',
};
