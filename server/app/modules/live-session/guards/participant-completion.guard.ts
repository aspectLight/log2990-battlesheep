import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants.model';

export function isCompleteParticipant(participant: LobbyParticipant): participant is CompleteLobbyParticipant {
    return 'name' in participant && 'avatar' in participant && 'attributeModifier' in participant && 'attributes' in participant;
}

export function countCompletedParticipants(players: LobbyParticipant[]): number {
    return players.filter((player) => isCompleteParticipant(player)).length;
}

export function countPendingParticipants(players: LobbyParticipant[]): number {
    return players.length - countCompletedParticipants(players);
}
