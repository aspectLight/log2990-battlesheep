import * as participantCompletionGuard from '@app/modules/live-session/guards/participant-completion.guard';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { RoomCreationValidator } from '@app/modules/live-session/validators/room-creation/room-creation.validator';
import { RoomFailureReason } from '@common/dtos/room-event.dto';

describe('RoomCreationValidator', () => {
    describe('validateAccessCode', () => {
        it('should return invalid with RoomNotFound reason when lobby is null', () => {
            // Arrange
            const lobby = null;

            // Act
            const result = RoomCreationValidator.validateAccessCode(lobby);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
            expect(result.roomState).toBeUndefined();
        });

        it('should return invalid with RoomLocked reason when lobby is locked', () => {
            // Arrange
            const completedPlayerCount = 2;
            jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(completedPlayerCount);

            const lobby = {
                players: [],
                maxPlayers: 4,
                isLocked: true,
            } as GameLobby;

            // Act
            const result = RoomCreationValidator.validateAccessCode(lobby);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomLocked);
            expect(result.roomState).toEqual({
                isLocked: true,
                isFull: false,
                completedPlayerCount,
            });
        });

        it('should return invalid with RoomFull reason when lobby is full', () => {
            // Arrange
            const completedPlayerCount = 4;
            jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(completedPlayerCount);

            const lobby = {
                players: [],
                maxPlayers: 4,
                isLocked: false,
            } as GameLobby;

            // Act
            const result = RoomCreationValidator.validateAccessCode(lobby);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomFull);
            expect(result.roomState).toEqual({
                isLocked: false,
                isFull: true,
                completedPlayerCount,
            });
        });

        it('should return valid when lobby exists, is not locked, and is not full', () => {
            // Arrange
            const completedPlayerCount = 2;
            jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(completedPlayerCount);

            const lobby = {
                players: [],
                maxPlayers: 4,
                isLocked: false,
            } as GameLobby;

            // Act
            const result = RoomCreationValidator.validateAccessCode(lobby);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.reason).toBeUndefined();
            expect(result.roomState).toEqual({
                isLocked: false,
                isFull: false,
                completedPlayerCount,
            });
        });

        afterEach(() => {
            jest.restoreAllMocks();
        });
    });
});
