import { AdminLeftNotificationDto, PlayerKickedNotificationDto, WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';

export function hasPlayerId(event: AdminLeftNotificationDto): event is AdminLeftNotificationDto & { playerId: string } {
    return !!event && 'playerId' in event;
}

export function hasPlayersList(
    event: AdminLeftNotificationDto | PlayerKickedNotificationDto,
): event is AdminLeftNotificationDto & { players: WaitingRoomPlayerDto[] } {
    return !!event && 'players' in event && Array.isArray((event as { players: unknown }).players);
}
