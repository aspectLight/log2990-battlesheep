import { CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { LobbyParticipant } from '@app/types/lobby.type';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { isCompleteParticipant } from './participant.guard';

fdescribe('Participant Guards', () => {
    describe('isCompleteParticipant', () => {
        it('should return true for a complete participant', () => {
            // Arrange
            const completeParticipant: CompleteLobbyParticipant = {
                id: 'player-123',
                name: 'TestPlayer',
                avatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Health,
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Speed]: 8,
                    [Attribute.Attack]: 6,
                    [Attribute.Defense]: 7,
                },
            };

            // Act
            const result = isCompleteParticipant(completeParticipant);

            // Assert
            expect(result).toBeTruthy();
        });

        it('should return false for a basic participant', () => {
            // Arrange
            const basicParticipant: LobbyParticipant = {
                id: 'player-123',
            };

            // Act
            const result = isCompleteParticipant(basicParticipant);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for participant missing name', () => {
            // Arrange
            const incompleteParticipant: LobbyParticipant = {
                id: 'player-123',
                avatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Health,
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Speed]: 8,
                    [Attribute.Attack]: 6,
                    [Attribute.Defense]: 7,
                },
            } as CompleteLobbyParticipant;

            // Act
            const result = isCompleteParticipant(incompleteParticipant);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for participant missing avatar', () => {
            // Arrange
            const incompleteParticipant: LobbyParticipant = {
                id: 'player-123',
                name: 'TestPlayer',
                attributeModifier: Attribute.Health,
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Speed]: 8,
                    [Attribute.Attack]: 6,
                    [Attribute.Defense]: 7,
                },
            } as CompleteLobbyParticipant;

            // Act
            const result = isCompleteParticipant(incompleteParticipant);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for participant missing attributeModifier', () => {
            // Arrange
            const incompleteParticipant: LobbyParticipant = {
                id: 'player-123',
                name: 'TestPlayer',
                avatar: Avatar.BlueWarrior,
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Speed]: 8,
                    [Attribute.Attack]: 6,
                    [Attribute.Defense]: 7,
                },
            } as CompleteLobbyParticipant;

            // Act
            const result = isCompleteParticipant(incompleteParticipant);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for participant missing attributes', () => {
            // Arrange
            const incompleteParticipant: LobbyParticipant = {
                id: 'player-123',
                name: 'TestPlayer',
                avatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Health,
            } as CompleteLobbyParticipant;

            // Act
            const result = isCompleteParticipant(incompleteParticipant);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for undefined participant', () => {
            // Arrange
            const participant: LobbyParticipant = undefined as unknown as LobbyParticipant;

            // Act
            const result = isCompleteParticipant(participant);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for null participant', () => {
            // Arrange
            const participant: LobbyParticipant = null as unknown as LobbyParticipant;

            // Act
            const result = isCompleteParticipant(participant);

            // Assert
            expect(result).toBeFalsy();
        });
    });
});
