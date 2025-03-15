import { Injectable } from '@angular/core';
import { ParticipantDto } from '@app/interfaces/session.interface';
import { CompleteLobbyParticipant } from '@app/model/participants';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

@Injectable({
    providedIn: 'root',
})
export class ParticipantMapperService {
    mapToParticipant(dto: ParticipantDto, id: string): CompleteLobbyParticipant {
        return {
            id,
            name: dto.name,
            avatar: dto.avatar,
            attributeModifier: dto.attributeModifier,
            attributes: dto.attributes,
        };
    }

    mapParticipantsList(dtos: ParticipantDto[], socketId: string): CompleteLobbyParticipant[] {
        if (!dtos || !Array.isArray(dtos)) {
            return [];
        }

        const validParticipants = this.filterValidParticipants(dtos);

        return validParticipants.map((dto) => {
            const participantId = dto.playerId || socketId;

            return this.mapToParticipant(dto, participantId);
        });
    }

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
