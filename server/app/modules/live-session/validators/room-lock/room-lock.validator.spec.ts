import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { RoomLockValidator } from './room-lock.validator';

fdescribe('RoomLockValidator', () => {
    let mockLobby: GameLobby;
    const hostId = 'host123';
    const nonHostId = 'nonHost123';

    beforeEach(() => {
        mockLobby = {
            channelId: 'testChannel',
            gameTemplateId: 'testTemplate',
            hostId,
            maxPlayers: 2,
            players: [] as LobbyParticipant[],
            isLocked: false,
            isInLiveMode: false,
        };
    });

    describe('validateLockOperation', () => {
        it('should return invalid result when lobby is null', () => {
            const result = RoomLockValidator.validateLockOperation(null, hostId, true);
            expect(result).toEqual({
                isValid: false,
                reason: RoomFailureReason.RoomNotFound,
                currentLockState: false,
            });
        });

        it('should return invalid result when client is not host', () => {
            const result = RoomLockValidator.validateLockOperation(mockLobby, nonHostId, true);
            expect(result).toEqual({
                isValid: false,
                reason: RoomFailureReason.NotAdmin,
                currentLockState: false,
            });
        });

        it('should return valid result when host tries to lock the room', () => {
            const result = RoomLockValidator.validateLockOperation(mockLobby, hostId, true);
            expect(result).toEqual({
                isValid: true,
                currentLockState: false,
            });
        });

        it('should return invalid result when trying to unlock a full room', () => {
            const player1: CompleteLobbyParticipant = {
                id: 'player1',
                name: 'Player 1',
                avatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Attack,
                attributes: {
                    [Attribute.Attack]: 1,
                    [Attribute.Defense]: 1,
                    [Attribute.Health]: 1,
                    [Attribute.Speed]: 1,
                },
            };
            const player2: CompleteLobbyParticipant = {
                id: 'player2',
                name: 'Player 2',
                avatar: Avatar.RedWarrior,
                attributeModifier: Attribute.Defense,
                attributes: {
                    [Attribute.Attack]: 1,
                    [Attribute.Defense]: 1,
                    [Attribute.Health]: 1,
                    [Attribute.Speed]: 1,
                },
            };
            mockLobby.players = [player1, player2];
            mockLobby.isLocked = true;

            const result = RoomLockValidator.validateLockOperation(mockLobby, hostId, false);
            expect(result).toEqual({
                isValid: false,
                reason: RoomFailureReason.RoomFull,
                currentLockState: true,
            });
        });

        it('should return valid result when unlocking a non-full room', () => {
            const player1: CompleteLobbyParticipant = {
                id: 'player1',
                name: 'Player 1',
                avatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Attack,
                attributes: {
                    [Attribute.Attack]: 1,
                    [Attribute.Defense]: 1,
                    [Attribute.Health]: 1,
                    [Attribute.Speed]: 1,
                },
            };
            mockLobby.players = [player1];
            mockLobby.isLocked = true;

            const result = RoomLockValidator.validateLockOperation(mockLobby, hostId, false);
            expect(result).toEqual({
                isValid: true,
                currentLockState: true,
            });
        });

        it('should consider current lock state in response', () => {
            mockLobby.isLocked = true;
            const result = RoomLockValidator.validateLockOperation(mockLobby, nonHostId, true);
            expect(result.currentLockState).toBe(true);
        });
    });
});
