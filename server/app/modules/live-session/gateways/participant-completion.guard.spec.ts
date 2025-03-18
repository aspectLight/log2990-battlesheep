import {
    countCompletedParticipants,
    countPendingParticipants,
    isCompleteParticipant,
} from '@app/modules/live-session/guards/participant-completion.guard';
import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

describe('Participant Completion Guard', () => {
    // Test constants
    const attributes = {
        [Attribute.Attack]: 5,
        [Attribute.Defense]: 3,
        [Attribute.Health]: 7,
        [Attribute.Speed]: 4,
    };

    // Mock participants
    const createCompleteParticipant = (id: string): CompleteLobbyParticipant => ({
        id,
        name: `Player ${id}`,
        avatar: Avatar.BluePawn,
        attributeModifier: Attribute.Attack,
        attributes,
    });

    const createIncompleteParticipant = (id: string): LobbyParticipant => ({
        id,
    });

    describe('isCompleteParticipant', () => {
        it('should return true for a complete participant', () => {
            // Arrange
            const completeParticipant = createCompleteParticipant('p1');

            // Act
            const result = isCompleteParticipant(completeParticipant);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false for an incomplete participant', () => {
            // Arrange
            const incompleteParticipant = createIncompleteParticipant('p1');

            // Act
            const result = isCompleteParticipant(incompleteParticipant);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false for a partially complete participant', () => {
            // Arrange
            const partialParticipant = {
                id: 'p1',
                name: 'Player 1',
                // Missing avatar, attributeModifier, attributes
            } as LobbyParticipant;

            // Act
            const result = isCompleteParticipant(partialParticipant);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('countCompletedParticipants', () => {
        it('should count zero completed participants in an empty array', () => {
            // Arrange
            const participants: LobbyParticipant[] = [];

            // Act
            const result = countCompletedParticipants(participants);

            // Assert
            expect(result).toBe(0);
        });

        it('should count zero completed participants when all are incomplete', () => {
            // Arrange
            const participants: LobbyParticipant[] = [
                createIncompleteParticipant('p1'),
                createIncompleteParticipant('p2'),
                createIncompleteParticipant('p3'),
            ];

            // Act
            const result = countCompletedParticipants(participants);

            // Assert
            expect(result).toBe(0);
        });

        it('should count all completed participants', () => {
            // Arrange
            const participants: LobbyParticipant[] = [
                createCompleteParticipant('p1'),
                createCompleteParticipant('p2'),
                createCompleteParticipant('p3'),
            ];

            // Act
            const result = countCompletedParticipants(participants);

            // Assert
            expect(result).toBe(3);
        });

        it('should count mixed complete and incomplete participants correctly', () => {
            // Arrange
            const participants: LobbyParticipant[] = [
                createCompleteParticipant('p1'),
                createIncompleteParticipant('p2'),
                createCompleteParticipant('p3'),
                createIncompleteParticipant('p4'),
            ];

            // Act
            const result = countCompletedParticipants(participants);

            // Assert
            expect(result).toBe(2);
        });
    });

    describe('countPendingParticipants', () => {
        it('should count zero pending participants in an empty array', () => {
            // Arrange
            const participants: LobbyParticipant[] = [];

            // Act
            const result = countPendingParticipants(participants);

            // Assert
            expect(result).toBe(0);
        });

        it('should count zero pending participants when all are complete', () => {
            // Arrange
            const participants: LobbyParticipant[] = [
                createCompleteParticipant('p1'),
                createCompleteParticipant('p2'),
                createCompleteParticipant('p3'),
            ];

            // Act
            const result = countPendingParticipants(participants);

            // Assert
            expect(result).toBe(0);
        });

        it('should count all pending participants', () => {
            // Arrange
            const participants: LobbyParticipant[] = [
                createIncompleteParticipant('p1'),
                createIncompleteParticipant('p2'),
                createIncompleteParticipant('p3'),
            ];

            // Act
            const result = countPendingParticipants(participants);

            // Assert
            expect(result).toBe(3);
        });

        it('should count mixed complete and pending participants correctly', () => {
            // Arrange
            const participants: LobbyParticipant[] = [
                createCompleteParticipant('p1'),
                createIncompleteParticipant('p2'),
                createCompleteParticipant('p3'),
                createIncompleteParticipant('p4'),
            ];

            // Act
            const result = countPendingParticipants(participants);

            // Assert
            expect(result).toBe(2);
        });
    });
});
