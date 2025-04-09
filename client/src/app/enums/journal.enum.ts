export enum JournalEventType {
    NewTurn = 'new_turn',
    FightStart = 'fight_start',
    FightEnd = 'fight_end',
    FightWinner = 'fight_winner',
    DoorOpened = 'door_opened',
    DoorClosed = 'door_closed',
    DebugModeOn = 'debug_mode_on',
    DebugModeOff = 'debug_mode_off',
    PlayerQuit = 'player_quit',
    GameEnd = 'game_end',
    Attack = 'attack',
    AttackResult = 'attack_result',
    EvasionAttempt = 'evasion_attempt',
    ItemPickup = 'item_pickup',
    InventoryFull = 'inventory_full',
    ItemSwapped = 'item_swapped',
}

export enum CombatRole {
    Attacker = 'attacker',
    Defender = 'defender',
    Observer = 'observer',
}

export enum CombatVictoryRole {
    Winner = 'winner',
    Loser = 'loser',
    Observer = 'observer',
}

export enum CombatEvasionRole {
    Attacker = 'attacker',
    Evader = 'evader',
    Observer = 'observer',
}

export enum CombatAbandonmentRole {
    Abandoner = 'abandoner',
    Abandoned = 'abandoned',
    Observer = 'observer',
}

export enum PlayerRole {
    Attacker = 'attacker',
    Defender = 'defender',
    Initiator = 'initiator',
    Target = 'target',
    OpeningDoor = 'opening_door',
    ClosingDoor = 'closing_door',
}

export enum AdminRole {
    Admin = 'admin',
    Observer = 'observer',
}

export enum DebugModeState {
    Enabled = 'enabled',
    Disabled = 'disabled',
}

export enum PlayerInvolvement {
    Involved = 'involved',
    NotInvolved = 'not_involved',
}

export enum TurnStatus {
    YourTurn = 'your_turn',
    OpponentTurn = 'opponent_turn',
    OtherTurn = 'other_turn',
}

export enum CommunicationTab {
    Chat = 'chat',
    Journal = 'journal',
}
