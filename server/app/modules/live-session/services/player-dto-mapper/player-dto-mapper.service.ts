import { Injectable } from '@nestjs/common';

import { isCompleteParticipant } from '@app/modules/live-session/guards/participant-completion.guard';
import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { CompleteLobbyParticipantDto, WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';

@Injectable()
export class PlayerDtoMapperService {
    mapPlayersToDto(players: (BasicLobbyParticipant | CompleteLobbyParticipant)[]): WaitingRoomPlayerDto[] {
        return players.map((player) => {
            const dto: WaitingRoomPlayerDto = { id: player.id };
            if (isCompleteParticipant(player)) {
                dto.name = player.name;
                dto.avatar = player.avatar;
                dto.attributeModifier = player.attributeModifier;
                dto.attributes = player.attributes;
            }
            return dto;
        });
    }

    mapPlayerDtosToParticipants(playerDtos: WaitingRoomPlayerDto[]): CompleteLobbyParticipantDto[] {
        return playerDtos
            .filter((player) => player.name !== undefined)
            .map(
                (player) =>
                    ({
                        playerId: player.id,
                        name: player.name ?? '',
                        avatar: player.avatar,
                        attributeModifier: player.attributeModifier,
                        attributes: player.attributes || {},
                    }) as CompleteLobbyParticipantDto,
            );
    }
}
