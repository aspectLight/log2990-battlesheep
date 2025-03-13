import { Injectable } from '@angular/core';
import { ParticipantDto } from '@app/interfaces/dto-mapper.interfaces';
import { CompleteLobbyParticipant } from '@app/model/participants';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

/**
 * Service for mapping between participant DTOs and domain models
 */
@Injectable({
    providedIn: 'root',
})
export class ParticipantMapperService {
    /**
     * Maps a participant DTO to a complete lobby participant
     * @param dto The DTO from socket events
     * @param id The participant ID to assign
     * @returns A complete lobby participant
     */
    mapToParticipant(dto: ParticipantDto, id: string): CompleteLobbyParticipant {
        return {
            id,
            name: dto.name,
            avatar: dto.avatar,
            attributeModifier: dto.attributeModifier,
            attributes: dto.attributes,
        };
    }

    /**
     * Maps a list of participant DTOs to complete lobby participants
     * @param dtos List of DTOs from socket events
     * @param socketId Current user's socket ID
     * @param isHost Whether the current user is the host
     * @returns List of complete lobby participants
     */
    mapParticipantsList(dtos: ParticipantDto[], socketId: string, isHost: boolean): CompleteLobbyParticipant[] {
        if (!dtos || !Array.isArray(dtos)) {
            return [];
        }

        const validParticipants = this.filterValidParticipants(dtos);

        return validParticipants.map((dto, index) => {
            const isCurrentPlayer = isHost && index === 0;
            const participantId = isCurrentPlayer ? socketId : `player-${index}`;

            return this.mapToParticipant(dto, participantId);
        });
    }

    /**
     * Creates a host participant from creation parameters
     * @param hostId The host's ID (socket ID)
     * @param name Host's display name
     * @param avatar Host's avatar
     * @param attributeModifier Host's primary attribute
     * @param attributes Host's attribute values
     * @returns A complete lobby participant for the host
     */
    createHostParticipant(
        hostId: string,
        name: string,
        avatar: Avatar,
        attributeModifier: Attribute,
        attributes: Record<Attribute, number>,
    ): CompleteLobbyParticipant {
        return {
            id: hostId,
            name,
            avatar,
            attributeModifier,
            attributes,
        };
    }

    /**
     * Filters out invalid participant DTOs
     * @param participants List of potential participant DTOs
     * @returns List of valid participant DTOs
     */
    private filterValidParticipants(participants: ParticipantDto[]): ParticipantDto[] {
        return participants.filter(
            (participant) =>
                !!participant &&
                !!participant.name &&
                participant.avatar !== undefined &&
                participant.attributeModifier !== undefined &&
                participant.attributes !== undefined,
        );
    }
}
