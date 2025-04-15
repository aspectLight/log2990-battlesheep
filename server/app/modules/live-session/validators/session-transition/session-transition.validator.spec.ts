import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { SessionTransitionValidator } from '@app/modules/live-session/validators/session-transition/session-transition.validator';
import { StartGameFailureReason } from '@common/dtos/room-event.dto';

describe('SessionTransitionValidator', () => {
    describe('validateLobby', () => {
        it('should return invalid with RoomNotFound reason when lobby is null', () => {
            // Arrange
            const lobby = null;
            const clientId = 'client1';

            // Act
            const result = SessionTransitionValidator.validateLobby(lobby, clientId);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(StartGameFailureReason.RoomNotFound);
        });

        it('should return invalid with NotAdmin reason when client is not host', () => {
            // Arrange
            const lobby = {
                hostId: 'host1',
            } as GameLobby;
            const clientId = 'client1';

            // Act
            const result = SessionTransitionValidator.validateLobby(lobby, clientId);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(StartGameFailureReason.NotAdmin);
        });

        it('should return valid when client is host', () => {
            // Arrange
            const hostId = 'host1';
            const lobby = {
                hostId,
            } as GameLobby;

            // Act
            const result = SessionTransitionValidator.validateLobby(lobby, hostId);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.reason).toBeUndefined();
        });
    });

    describe('validatePlayerCount', () => {
        it('should return invalid with NotEnoughPlayers reason when completed players count is less than min players', () => {
            // Arrange
            const completedPlayers = 1;
            const minPlayers = 2;
            const maxPlayers = 4;

            // Act
            const result = SessionTransitionValidator.validatePlayerCount(completedPlayers, minPlayers, maxPlayers);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(StartGameFailureReason.NotEnoughPlayers);
        });

        it('should return invalid with TooManyPlayers reason when completed players count exceeds max players', () => {
            // Arrange
            const completedPlayers = 5;
            const minPlayers = 2;
            const maxPlayers = 4;

            // Act
            const result = SessionTransitionValidator.validatePlayerCount(completedPlayers, minPlayers, maxPlayers);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(StartGameFailureReason.TooManyPlayers);
        });

        it('should return valid when completed players count is within valid range', () => {
            // Arrange
            const completedPlayers = 3;
            const minPlayers = 2;
            const maxPlayers = 4;

            // Act
            const result = SessionTransitionValidator.validatePlayerCount(completedPlayers, minPlayers, maxPlayers);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.reason).toBeUndefined();
        });

        it('should return valid when completed players count equals min players', () => {
            // Arrange
            const minPlayers = 2;
            const completedPlayers = minPlayers;
            const maxPlayers = 4;

            // Act
            const result = SessionTransitionValidator.validatePlayerCount(completedPlayers, minPlayers, maxPlayers);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.reason).toBeUndefined();
        });

        it('should return valid when completed players count equals max players', () => {
            // Arrange
            const maxPlayers = 4;
            const completedPlayers = maxPlayers;
            const minPlayers = 2;

            // Act
            const result = SessionTransitionValidator.validatePlayerCount(completedPlayers, minPlayers, maxPlayers);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.reason).toBeUndefined();
        });
    });
});
