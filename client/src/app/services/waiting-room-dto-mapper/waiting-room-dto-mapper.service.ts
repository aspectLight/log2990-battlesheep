import { Injectable } from '@angular/core';
import { ParticipantDto } from '@app/interfaces/player/participant.interface';
import { LobbyPlayersChangedEventDto, WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';
@Injectable({
    providedIn: 'root',
})
export class WaitingRoomDtoMapperService {
    convertWaitingRoomPlayersToParticipants(players: WaitingRoomPlayerDto[]): ParticipantDto[] {
        if (!players || !Array.isArray(players) || players.length === 0) {
            return [];
        }

        return players
            .filter((player) => !!player)
            .map((player) => ({
                id: player.id,
                name: player.name,
                avatar: player.avatar,
                attributeModifier: player.attributeModifier,
                attributes: player.attributes,
            })) as ParticipantDto[];
    }

    convertLobbyEventToParticipants(event: LobbyPlayersChangedEventDto): ParticipantDto[] {
        if (!event.participants || !Array.isArray(event.participants)) {
            return [];
        }

        return event.participants.map((participant) => ({
            id: participant.playerId,
            playerId: participant.playerId,
            name: participant.name,
            avatar: participant.avatar,
            attributeModifier: participant.attributeModifier,
            attributes: participant.attributes,
        })) as ParticipantDto[];
    }
}
