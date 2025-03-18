import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { CombatInitializeResponseDto } from '@common/dtos/combat-event.dto';

/**
 * Combat result including updated participants and winner information
 */
export interface CombatResult {
    readonly attacker: SessionParticipant;
    readonly defender: SessionParticipant;
    readonly winnerId: string;
    readonly newPosition: GridCoordinate;
    readonly hasReachedWinThreshold?: boolean;
}

/**
 * @interface CombatParticipants
 * @description The players involved in a combat scenario
 */
export interface CombatParticipants {
    readonly attackerId: string;
    readonly defenderId: string;
    readonly channelId: string;
}

/**
 * @interface CombatValidationResult
 * @description Result of combat request validation
 */
export interface CombatValidationResult {
    readonly isValid: boolean;
    readonly response?: CombatInitializeResponseDto;
    readonly errorMessage?: string;
}

/**
 * @interface SessionValidationResult
 * @description Result of session validation for combat
 */
export interface SessionValidationResult {
    readonly isValid: boolean;
    readonly response?: CombatInitializeResponseDto;
    readonly errorMessage?: string;
}

/**
 * @interface CombatProcessResult
 * @description Result of processing combat between two players
 */
export interface CombatProcessResult {
    readonly success: boolean;
    readonly winnerId?: string;
    readonly loserId?: string;
    readonly response: CombatInitializeResponseDto;
}

/**
 * @interface BroadcastParams
 * @description Parameters for broadcasting combat results
 */
export interface BroadcastParams {
    readonly channelId: string;
    readonly winnerId: string;
    readonly loserId: string;
}

/**
 * @interface CombatPlayers
 * @description Players involved in combat
 */
export interface CombatPlayers {
    readonly attacker: SessionParticipant;
    readonly defender: SessionParticipant;
}
