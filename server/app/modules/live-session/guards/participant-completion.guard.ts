import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants';

/**
 * Type guard to check if a participant has completed character creation
 */
export function isCompleteParticipant(participant: LobbyParticipant): participant is CompleteLobbyParticipant {
    return 'name' in participant && 'avatar' in participant && 'attributeModifier' in participant && 'attributes' in participant;
}

/**
 * Count the number of participants who have completed character creation
 */
export function countCompletedParticipants(players: LobbyParticipant[]): number {
    return players.filter((player) => isCompleteParticipant(player)).length;
}

/**
 * Count the number of participants who are still in character creation
 */
export function countPendingParticipants(players: LobbyParticipant[]): number {
    return players.length - countCompletedParticipants(players);
}
