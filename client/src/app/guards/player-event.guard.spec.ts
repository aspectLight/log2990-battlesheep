import { AdminLeftNotificationDto, PlayerKickedNotificationDto, WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';
import { hasPlayerId, hasPlayersList } from './player-event.guard';

fdescribe('Player Event Guards', () => {
    describe('hasPlayerId', () => {
        it('should return true when event has playerId property', () => {
            // Arrange
            const event: AdminLeftNotificationDto = {
                roomId: 'room-123',
                playerId: 'player-123',
            };

            // Act
            const result = hasPlayerId(event);

            // Assert
            expect(result).toBeTruthy();
        });

        it('should return false when event does not have playerId property', () => {
            // Arrange
            const event = {
                roomId: 'room-123',
            } as AdminLeftNotificationDto;

            // Act
            const result = hasPlayerId(event);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for undefined event', () => {
            // Arrange
            const event = undefined as unknown as AdminLeftNotificationDto;

            // Act
            const result = hasPlayerId(event);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for null event', () => {
            // Arrange
            const event = null as unknown as AdminLeftNotificationDto;

            // Act
            const result = hasPlayerId(event);

            // Assert
            expect(result).toBeFalsy();
        });
    });

    describe('hasPlayersList', () => {
        it('should return true when AdminLeftNotificationDto has players array', () => {
            // Arrange
            const event: AdminLeftNotificationDto & { players: WaitingRoomPlayerDto[] } = {
                roomId: 'room-123',
                playerId: 'player-123',
                players: [{ id: 'player-1' }, { id: 'player-2', name: 'Player 2' }],
            };

            // Act
            const result = hasPlayersList(event);

            // Assert
            expect(result).toBeTruthy();
        });

        it('should return true when PlayerKickedNotificationDto has players array', () => {
            // Arrange
            const event: PlayerKickedNotificationDto = {
                roomId: 'room-123',
                playerId: 'player-123',
                players: [{ id: 'player-1' }, { id: 'player-2', name: 'Player 2' }],
            };

            // Act
            const result = hasPlayersList(event);

            // Assert
            expect(result).toBeTruthy();
        });

        it('should return false when event does not have players property', () => {
            // Arrange
            const event: AdminLeftNotificationDto = {
                roomId: 'room-123',
                playerId: 'player-123',
            };

            // Act
            const result = hasPlayersList(event);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false when players property is not an array', () => {
            // Arrange
            const event = {
                roomId: 'room-123',
                playerId: 'player-123',
                players: 'not an array',
            } as unknown as AdminLeftNotificationDto;

            // Act
            const result = hasPlayersList(event);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for undefined event', () => {
            // Arrange
            const event = undefined as unknown as AdminLeftNotificationDto;

            // Act
            const result = hasPlayersList(event);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for null event', () => {
            // Arrange
            const event = null as unknown as AdminLeftNotificationDto;

            // Act
            const result = hasPlayersList(event);

            // Assert
            expect(result).toBeFalsy();
        });
    });
});
