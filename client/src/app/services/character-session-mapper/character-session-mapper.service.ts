import { Injectable } from '@angular/core';
import { isCompleteParticipant } from '@app/guards/participant.guard';
import { CharacterSessionBuilder } from '@app/interfaces/player/character.interface';
import { CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { LobbyCreationParams } from '@app/interfaces/session/lobby.interface';
import { CreateRoomRequestDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';

@Injectable({
    providedIn: 'root',
})
export class CharacterSessionMapperService {
    mapCharacterToParticipant(character: CharacterSessionBuilder, playerId: string): CompleteLobbyParticipant {
        const defaultAttribute = character.attributeModifier || (Object.values(Attribute)[0] as Attribute);

        if (!character.avatar) {
            throw new Error('Character must have an avatar');
        }

        return {
            id: playerId,
            name: character.name,
            avatar: character.avatar,
            attributeModifier: defaultAttribute,
            attributes: character.attributes,
        };
    }

    createLobbyParams(character: CharacterSessionBuilder, playerId: string, gameTemplateId: string): LobbyCreationParams {
        const participant = this.mapCharacterToParticipant(character, playerId);

        return {
            gameTemplateId,
            participant,
        };
    }

    mapLobbyParamsToCreateRoomRequest(params: LobbyCreationParams): CreateRoomRequestDto {
        const { gameTemplateId, participant } = params;

        if (!isCompleteParticipant(participant)) {
            throw new Error('Participant must be complete to create a room');
        }

        return {
            gameTemplateId,
            hostName: participant.name,
            hostAvatar: participant.avatar,
            attributeModifier: participant.attributeModifier,
            attributes: participant.attributes,
        };
    }
}
