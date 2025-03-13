import { Injectable } from '@angular/core';
import { CharacterSessionBuilder } from '@app/interfaces/sprint2';
import { LobbyCreationParams } from '@app/model/lobby';
import { CompleteLobbyParticipant, isCompleteParticipant } from '@app/model/participants';
import { CreateRoomRequestDto } from '@common/dto/session/requests/create-room.request';
import { Attribute } from '@common/enums/attribute.enum';

/**
 * Service to handle mapping between character data and session/lobby data
 */
@Injectable({
    providedIn: 'root',
})
export class CharacterSessionMapperService {
    /**
     * Maps character data to a complete lobby participant
     * @param character The character data
     * @param playerId The player ID
     * @returns A complete lobby participant
     */
    mapCharacterToParticipant(character: CharacterSessionBuilder, playerId: string): CompleteLobbyParticipant {
        // Get a default attribute if attributeModifier is null
        const defaultAttribute = character.attributeModifier || (Object.values(Attribute)[0] as Attribute);

        return {
            id: playerId,
            name: character.name,
            avatar: character.avatar,
            attributeModifier: defaultAttribute,
            attributes: character.attributes,
        };
    }

    /**
     * Creates lobby creation parameters from character and game data
     * @param character The character data
     * @param playerId The player ID
     * @param gameTemplateId The game template ID
     * @returns Lobby creation parameters
     */
    createLobbyParams(character: CharacterSessionBuilder, playerId: string, gameTemplateId: string): LobbyCreationParams {
        const participant = this.mapCharacterToParticipant(character, playerId);

        return {
            gameTemplateId,
            participant,
        };
    }

    /**
     * Maps lobby creation parameters to create room request DTO
     * @param params Lobby creation parameters
     * @returns Create room request DTO
     */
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
