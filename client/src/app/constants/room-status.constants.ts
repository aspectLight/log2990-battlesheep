import { RoomStatusType } from '@app/enums/room-status.enum';

export const ROOM_STATUS_MESSAGES: Record<RoomStatusType, string> = {
    [RoomStatusType.Locked]: "Cette session a été verrouillée par l'hôte et n'accepte plus de nouveaux joueurs.",
    [RoomStatusType.Full]: "Cette session est complète et n'accepte plus de nouveaux joueurs.",
};

export const ROOM_STATUS_TITLES: Record<RoomStatusType, string> = {
    [RoomStatusType.Locked]: 'Session Verrouillée',
    [RoomStatusType.Full]: 'Session Complète',
};
