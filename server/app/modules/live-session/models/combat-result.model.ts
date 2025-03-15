import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';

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
