import { CompleteLobbyParticipant, LobbyParticipant } from '@app/model/participants';

export function isCompleteParticipant(participant: LobbyParticipant): participant is CompleteLobbyParticipant {
    return 'name' in participant && 'avatar' in participant && 'attributeModifier' in participant && 'attributes' in participant;
}
