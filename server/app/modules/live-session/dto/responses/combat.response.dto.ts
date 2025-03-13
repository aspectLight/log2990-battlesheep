/**
 * Combat response status codes
 *
 * Defines the possible status codes for combat-related responses.
 * Used to indicate the success or failure of combat operations.
 */
export enum CombatResponseStatus {
    Success = 'SUCCESS',
    InvalidRequest = 'INVALID_REQUEST',
    ServerError = 'SERVER_ERROR',
}

/**
 * Response DTO for combat initialization
 *
 * Contains the result of a request to initialize combat between two players.
 * Includes status information and details about the participants.
 */
export interface CombatInitializeResponseDto {
    /**
     * The status code indicating success or failure
     */
    readonly status: CombatResponseStatus;

    /**
     * Unique identifier for the player who initiated the attack
     * Only included for successful responses
     */
    readonly attackerId?: string;

    /**
     * Unique identifier for the player defending against the attack
     * Only included for successful responses
     */
    readonly defenderId?: string;

    /**
     * Optional message providing additional details
     * Typically included for error cases to explain the failure
     */
    readonly message?: string;
}
