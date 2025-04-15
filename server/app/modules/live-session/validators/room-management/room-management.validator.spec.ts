import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { RoomManagementValidator } from '@app/modules/live-session/validators/room-management/room-management.validator';
import { RoomFailureReason } from '@common/dtos/room-event.dto';

describe('RoomManagementValidator', () => {
    describe('validateKickOperation', () => {
        it('should return invalid with RoomNotFound reason when lobby is null', () => {
            // Arrange
            const lobby = null;
            const adminId = 'admin1';

            // Act
            const result = RoomManagementValidator.validateKickOperation(lobby, adminId);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
        });

        it('should return invalid with NotAdmin reason when user is not the host', () => {
            // Arrange
            const lobby = {
                hostId: 'host1',
            } as GameLobby;
            const adminId = 'admin1';

            // Act
            const result = RoomManagementValidator.validateKickOperation(lobby, adminId);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.NotAdmin);
        });

        it('should return valid when user is the host', () => {
            // Arrange
            const hostId = 'host1';
            const lobby = {
                hostId,
            } as GameLobby;

            // Act
            const result = RoomManagementValidator.validateKickOperation(lobby, hostId);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.reason).toBeUndefined();
        });
    });
});
