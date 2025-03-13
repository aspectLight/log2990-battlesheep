/**
 * Turn transition reasons
 *
 * Defines the possible reasons why a turn transitions from one player to another.
 * Used to provide context about why the turn changed.
 */
export enum TurnTransitionReason {
    Abandonment = 'ABANDONMENT',
    Forwarded = 'FORWARDED',
}

/**
 * Game end reasons
 *
 * Defines the possible reasons why a game session has ended.
 * Provides context about how the winning condition was triggered.
 */
export enum GameEndReason {
    DefaultWin = 'DEFAULT_WIN', // When only one player remains
    Completed = 'COMPLETED', // When the game was played to completion
    CombatDomination = 'COMBAT_DOMINATION', // When a player wins a specific number of combats
}

/**
 * Event DTO for current player change
 *
 * Represents an update when the active player changes during gameplay.
 * Signals which player currently has control of the game.
 */
export interface CurrentPlayerChangedEventDto {
    /**
     * Unique identifier for the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * Unique identifier for the player who now has the active turn
     */
    readonly playerId: string;
}

/**
 * Event DTO for next player change
 *
 * Represents an update about which player will have the next turn.
 * Used to prepare the UI for the upcoming player's turn.
 */
export interface NextPlayerChangedEventDto {
    /**
     * Unique identifier for the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * Unique identifier for the player who will have the next turn
     */
    readonly playerId: string;
}

/**
 * Event DTO for game ended
 *
 * Represents the final state when a game session has concluded.
 * Contains information about why the game ended and who won.
 */
export interface GameEndedEventDto {
    /**
     * Unique identifier for the channel/room where the game was taking place
     */
    readonly channelId: string;

    /**
     * Unique identifier for the player who won the game
     */
    readonly winnerId: string;

    /**
     * The reason why the game ended
     */
    readonly reason: GameEndReason;
}
