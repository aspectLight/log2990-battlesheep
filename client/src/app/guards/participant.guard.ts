import { CompleteLobbyParticipant } from '@app/interfaces/player.interface';
import { LobbyParticipant } from '@app/types/lobby.type';

export function isCompleteParticipant(participant: LobbyParticipant): participant is CompleteLobbyParticipant {
    return 'name' in participant && 'avatar' in participant && 'attributeModifier' in participant && 'attributes' in participant;
}
