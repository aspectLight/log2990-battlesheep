import { FormControl } from '@angular/forms';

/**
 * Form structure for join game form
 */
export interface JoinGameForm {
    readonly [key: string]: FormControl<string>;
}

/**
 * Response from joinGame method
 */
export interface JoinGameResponse {
    readonly success: boolean;
    readonly accessCode: string;
    readonly joinedRoom?: boolean;
}

/**
 * Internal state for tracking error messages
 */
export interface JoinGameState {
    readonly error: string | null;
}
