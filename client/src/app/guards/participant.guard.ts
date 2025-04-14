import { CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { LobbyParticipant } from '@app/types/lobby.type';

export function isCompleteParticipant(participant: LobbyParticipant): participant is CompleteLobbyParticipant {
    return !!participant && 'name' in participant && 'avatar' in participant && 'attributeModifier' in participant && 'attributes' in participant;
}
