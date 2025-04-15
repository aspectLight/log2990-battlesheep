/* eslint-disable @typescript-eslint/no-explicit-any */
import * as participantCompletionGuard from '@app/modules/live-session/guards/participant-completion.guard';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { RoomJoinValidator } from '@app/modules/live-session/validators/room-join/room-join.validator';
import { RoomFailureReason } from '@common/dtos/room-event.dto';

describe('RoomJoinValidator', () => {
    describe('validateRoomForJoining', () => {
        it('should return invalid with RoomNotFound reason when lobby is null', () => {
            // Arrange
            const lobby = null;
            const clientId = 'client1';

            // Act
            const result = RoomJoinValidator.validateRoomForJoining(lobby, clientId);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
        });

        it('should return invalid with GameAlreadyStarted reason when game is already in live mode', () => {
            // Arrange
            const lobby = {
                isInLiveMode: true,
            } as GameLobby;
            const clientId = 'client1';

            // Act
            const result = RoomJoinValidator.validateRoomForJoining(lobby, clientId);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.GameAlreadyStarted);
        });

        it('should return invalid with RoomFull reason when room is full', () => {
            // Arrange
            const completedPlayersCount = 4;
            jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(completedPlayersCount);

            const lobby = {
                isInLiveMode: false,
                players: [],
                maxPlayers: 4,
            } as GameLobby;
            const clientId = 'client1';

            // Act
            const result = RoomJoinValidator.validateRoomForJoining(lobby, clientId);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomFull);
        });

        it('should return invalid with RoomLocked reason when room is locked and client is not host', () => {
            // Arrange
            const completedPlayersCount = 2;
            jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(completedPlayersCount);

            const lobby = {
                isInLiveMode: false,
                players: [],
                maxPlayers: 4,
                isLocked: true,
                hostId: 'host1',
            } as GameLobby;
            const clientId = 'client1';

            // Act
            const result = RoomJoinValidator.validateRoomForJoining(lobby, clientId);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomLocked);
        });

        it('should return valid when room is locked but client is the host', () => {
            // Arrange
            const completedPlayersCount = 2;
            jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(completedPlayersCount);

            const hostId = 'host1';
            const lobby = {
                isInLiveMode: false,
                players: [],
                maxPlayers: 4,
                isLocked: true,
                hostId,
            } as GameLobby;

            // Act
            const result = RoomJoinValidator.validateRoomForJoining(lobby, hostId);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.reason).toBeUndefined();
        });

        it('should return valid when all conditions are met', () => {
            // Arrange
            const completedPlayersCount = 2;
            jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(completedPlayersCount);

            const lobby = {
                isInLiveMode: false,
                players: [],
                maxPlayers: 4,
                isLocked: false,
            } as GameLobby;
            const clientId = 'client1';

            // Act
            const result = RoomJoinValidator.validateRoomForJoining(lobby, clientId);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.reason).toBeUndefined();
        });
    });

    describe('private methods', () => {
        describe('isGameAlreadyStarted', () => {
            it('should return true when game is in live mode', () => {
                // Arrange
                const lobby = {
                    isInLiveMode: true,
                } as GameLobby;

                // Act
                const result = (RoomJoinValidator as any).isGameAlreadyStarted(lobby);

                // Assert
                expect(result).toBe(true);
            });

            it('should return false when game is not in live mode', () => {
                // Arrange
                const lobby = {
                    isInLiveMode: false,
                } as GameLobby;

                // Act
                const result = (RoomJoinValidator as any).isGameAlreadyStarted(lobby);

                // Assert
                expect(result).toBe(false);
            });
        });

        describe('isRoomLocked', () => {
            it('should return true when room is locked and client is not host', () => {
                // Arrange
                const lobby = {
                    isLocked: true,
                    hostId: 'host1',
                } as GameLobby;
                const clientId = 'client1';

                // Act
                const result = (RoomJoinValidator as any).isRoomLocked(lobby, clientId);

                // Assert
                expect(result).toBe(true);
            });

            it('should return false when room is not locked', () => {
                // Arrange
                const lobby = {
                    isLocked: false,
                    hostId: 'host1',
                } as GameLobby;
                const clientId = 'client1';

                // Act
                const result = (RoomJoinValidator as any).isRoomLocked(lobby, clientId);

                // Assert
                expect(result).toBe(false);
            });

            it('should return false when room is locked but client is host', () => {
                // Arrange
                const hostId = 'host1';
                const lobby = {
                    isLocked: true,
                    hostId,
                } as GameLobby;

                // Act
                const result = (RoomJoinValidator as any).isRoomLocked(lobby, hostId);

                // Assert
                expect(result).toBe(false);
            });
        });

        describe('isRoomFull', () => {
            it('should return true when completed players count equals max players', () => {
                // Arrange
                const completedPlayersCount = 4;
                jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(completedPlayersCount);

                const lobby = {
                    players: [],
                    maxPlayers: 4,
                } as GameLobby;

                // Act
                const result = (RoomJoinValidator as any).isRoomFull(lobby);

                // Assert
                expect(result).toBe(true);
            });

            it('should return true when completed players count exceeds max players', () => {
                // Arrange
                const completedPlayersCount = 5;
                jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(completedPlayersCount);

                const lobby = {
                    players: [],
                    maxPlayers: 4,
                } as GameLobby;

                // Act
                const result = (RoomJoinValidator as any).isRoomFull(lobby);

                // Assert
                expect(result).toBe(true);
            });

            it('should return false when completed players count is less than max players', () => {
                // Arrange
                const completedPlayersCount = 2;
                jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(completedPlayersCount);

                const lobby = {
                    players: [],
                    maxPlayers: 4,
                } as GameLobby;

                // Act
                const result = (RoomJoinValidator as any).isRoomFull(lobby);

                // Assert
                expect(result).toBe(false);
            });
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });
});
