import { AvatarStatus } from '@app/interfaces/player/avatar.interface';
import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { Avatar } from '@common/enums/avatar.enum';

export type LobbyParticipant = BasicLobbyParticipant | CompleteLobbyParticipant;
export type AvatarStatusMap = Record<Avatar, AvatarStatus>;
