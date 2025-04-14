import { CompleteLobbyParticipant } from './participant.interface';

export interface AvatarStatus {
    readonly isAvailable: boolean;
    readonly owner: CompleteLobbyParticipant | null;
}
