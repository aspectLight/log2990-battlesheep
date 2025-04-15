import { Injectable } from '@angular/core';
import { CompleteLobbyParticipant, ParticipantDto } from '@app/interfaces/player/participant.interface';

@Injectable({
    providedIn: 'root',
})
export class ParticipantMapperService {
    mapParticipantsList(dtos: ParticipantDto[], socketId: string): CompleteLobbyParticipant[] {
        if (!dtos || !Array.isArray(dtos)) {
            return [];
        }

        const validParticipants = this.filterValidParticipants(dtos);

        return validParticipants.map((dto) => {
            // Using || instead of ?? here as we're performing boolean operations to check if any condition is true, not handling null/undefined cases
            // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
            const participantId = dto.playerId || dto.id || socketId;

            return this.mapToParticipant(dto, participantId);
        });
    }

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

    private mapToParticipant(dto: ParticipantDto, id: string): CompleteLobbyParticipant {
        return {
            id,
            name: dto.name,
            avatar: dto.avatar,
            attributeModifier: dto.attributeModifier,
            attributes: dto.attributes,
        };
    }
}
