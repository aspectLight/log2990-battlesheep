import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { countCompletedParticipants, countPendingParticipants, isCompleteParticipant } from './participant-completion.guard';

fdescribe('Participant Completion Guards', () => {
    // Mock data
    const completeParticipant: CompleteLobbyParticipant = {
        id: 'complete-participant-id',
        name: 'Complete Player',
        avatar: Avatar.RedWarrior,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 3,
            [Attribute.Speed]: 8,
        },
    };

    const incompleteParticipant: LobbyParticipant = {
        id: 'incomplete-participant-id',
    };

    const partiallyCompleteParticipant: LobbyParticipant = {
        id: 'partial-participant-id',
        name: 'Partial Player',
        avatar: Avatar.BlueWarrior,
    } as LobbyParticipant;

    describe('isCompleteParticipant', () => {
        it('should return true for a complete participant', () => {
            // Arrange
            const participant = { ...completeParticipant };

            // Act
            const result = isCompleteParticipant(participant);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false for an incomplete participant', () => {
            // Arrange
            const participant = { ...incompleteParticipant };

            // Act
            const result = isCompleteParticipant(participant);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false for a partially complete participant', () => {
            // Arrange
            const participant = { ...partiallyCompleteParticipant };

            // Act
            const result = isCompleteParticipant(participant);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('countCompletedParticipants', () => {
        it('should count only complete participants', () => {
            // Arrange
            const participants: LobbyParticipant[] = [
                completeParticipant,
                incompleteParticipant,
                partiallyCompleteParticipant,
                { ...completeParticipant, id: 'another-complete-id' },
            ];

            // Act
            const count = countCompletedParticipants(participants);

            // Assert
            expect(count).toBe(2);
        });

        it('should return 0 when no participants are complete', () => {
            // Arrange
            const participants: LobbyParticipant[] = [
                incompleteParticipant,
                partiallyCompleteParticipant,
                { ...incompleteParticipant, id: 'another-incomplete-id' },
            ];

            // Act
            const count = countCompletedParticipants(participants);

            // Assert
            expect(count).toBe(0);
        });

        it('should return 0 for an empty array', () => {
            // Arrange
            const participants: LobbyParticipant[] = [];

            // Act
            const count = countCompletedParticipants(participants);

            // Assert
            expect(count).toBe(0);
        });
    });

    describe('countPendingParticipants', () => {
        it('should count only incomplete participants', () => {
            // Arrange
            const participants: LobbyParticipant[] = [
                completeParticipant,
                incompleteParticipant,
                partiallyCompleteParticipant,
                { ...completeParticipant, id: 'another-complete-id' },
            ];

            // Act
            const count = countPendingParticipants(participants);

            // Assert
            expect(count).toBe(2);
        });

        it('should return 0 when all participants are complete', () => {
            // Arrange
            const participants: LobbyParticipant[] = [
                completeParticipant,
                { ...completeParticipant, id: 'another-complete-id' },
                { ...completeParticipant, id: 'yet-another-complete-id' },
            ];

            // Act
            const count = countPendingParticipants(participants);

            // Assert
            expect(count).toBe(0);
        });

        it('should return 0 for an empty array', () => {
            // Arrange
            const participants: LobbyParticipant[] = [];

            // Act
            const count = countPendingParticipants(participants);

            // Assert
            expect(count).toBe(0);
        });
    });
});
