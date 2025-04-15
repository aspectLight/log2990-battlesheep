import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { RoomValidator } from '@app/modules/live-session/validators/room/room.validator';
import { RoomFailureReason } from '@common/dtos/room-event.dto';

describe('RoomValidator', () => {
    describe('validate', () => {
        it('should return invalid with RoomNotFound reason when room is null', () => {
            // Arrange
            const room = null;
            const playerId = 'player1';
            const isFull = false;
            const isLocked = false;

            // Act
            const result = RoomValidator.validate(room, playerId, isFull, isLocked);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
        });

        it('should return invalid with PlayerAlreadyInRoom reason when player is not in room', () => {
            // Arrange
            const room = {
                players: [{ id: 'player2' }, { id: 'player3' }],
            } as GameLobby;
            const playerId = 'player1';
            const isFull = false;
            const isLocked = false;

            // Act
            const result = RoomValidator.validate(room, playerId, isFull, isLocked);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.PlayerAlreadyInRoom);
        });

        it('should return invalid with RoomFull reason when room is full', () => {
            // Arrange
            const room = {
                players: [{ id: 'player1' }, { id: 'player2' }],
            } as GameLobby;
            const playerId = 'player1';
            const isFull = true;
            const isLocked = false;

            // Act
            const result = RoomValidator.validate(room, playerId, isFull, isLocked);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomFull);
        });

        it('should return invalid with RoomLocked reason when room is locked', () => {
            // Arrange
            const room = {
                players: [{ id: 'player1' }, { id: 'player2' }],
            } as GameLobby;
            const playerId = 'player1';
            const isFull = false;
            const isLocked = true;

            // Act
            const result = RoomValidator.validate(room, playerId, isFull, isLocked);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomLocked);
        });

        it('should return valid when all conditions are met', () => {
            // Arrange
            const room = {
                players: [{ id: 'player1' }, { id: 'player2' }],
            } as GameLobby;
            const playerId = 'player1';
            const isFull = false;
            const isLocked = false;

            // Act
            const result = RoomValidator.validate(room, playerId, isFull, isLocked);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.reason).toBeUndefined();
        });
    });
});
