import { Injectable } from '@angular/core';
import { ParticipantDto } from '@app/interfaces/dto-mapper.interfaces';
import { LobbyPlayersChangedEventDto } from '@common/dto/session/events/waiting-room-event.dto';
import { WaitingRoomPlayerDto } from '@common/dto/session/waiting-room-player.dto';

/**
 * Service responsible for converting between waiting room DTOs and domain interface objects
 */
@Injectable({
    providedIn: 'root',
})
export class WaitingRoomDtoMapperService {
    /**
     * Converts WaitingRoomPlayerDto objects to ParticipantDto objects
     * @param players Array of waiting room player DTOs
     * @returns Array of participant DTOs (filtered to remove invalid entries)
     */
    convertWaitingRoomPlayersToParticipants(players: WaitingRoomPlayerDto[]): ParticipantDto[] {
        if (!players || !Array.isArray(players) || players.length === 0) {
            return [];
        }

        return players
            .filter((player) => !!player)
            .map((player) => ({
                name: player.name,
                avatar: player.avatar,
                attributeModifier: player.attributeModifier,
                attributes: player.attributes,
            })) as ParticipantDto[];
    }

    /**
     * Converts event participants to ParticipantDto objects
     * @param event Lobby players changed event
     * @returns Array of participant DTOs (filtered to remove invalid entries)
     */
    convertLobbyEventToParticipants(event: LobbyPlayersChangedEventDto): ParticipantDto[] {
        if (!event.participants || !Array.isArray(event.participants)) {
            return [];
        }

        return event.participants.map((participant) => ({
            name: participant.name,
            avatar: participant.avatar,
            attributeModifier: participant.attributeModifier,
            attributes: participant.attributes,
        })) as ParticipantDto[];
    }
}
