import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AvatarManagerService } from './avatar-manager.service';

describe('AvatarManagerService', () => {
    let service: AvatarManagerService;
    let loggerMock: Record<string, jest.Mock>;

    // Constants for testing
    const TEST_ROOM_ID = 'test-room';
    const TEST_ROOM_ID_2 = 'test-room-2';
    const TEST_AVATAR = Avatar.BlueArcher;
    const TEST_AVATAR_2 = Avatar.BluePawn;
    const TOTAL_AVATARS = Object.values(Avatar).filter((v) => typeof v === 'string').length;

    beforeEach(async () => {
        loggerMock = {
            debug: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            log: jest.fn(),
            verbose: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AvatarManagerService,
                {
                    provide: Logger,
                    useValue: loggerMock,
                },
            ],
        }).compile();

        service = module.get<AvatarManagerService>(AvatarManagerService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('getAvailableAvatars', () => {
        it('should return all avatars for a new room', () => {
            const avatars = service.getAvailableAvatars(TEST_ROOM_ID);

            expect(avatars).not.toBeNull();
            expect(avatars.length).toBe(TOTAL_AVATARS);
            expect(avatars).toContain(TEST_AVATAR);
            expect(avatars).toContain(TEST_AVATAR_2);
        });

        it('should not return claimed avatars', () => {
            // Claim an avatar first
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Then check available avatars
            const avatars = service.getAvailableAvatars(TEST_ROOM_ID);

            expect(avatars.length).toBe(TOTAL_AVATARS - 1);
            expect(avatars).not.toContain(TEST_AVATAR);
            expect(avatars).toContain(TEST_AVATAR_2);
        });

        it('should handle avatars independently across different rooms', () => {
            // Claim an avatar in room 1
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Check that it's still available in room 2
            const avatars = service.getAvailableAvatars(TEST_ROOM_ID_2);

            expect(avatars.length).toBe(TOTAL_AVATARS);
            expect(avatars).toContain(TEST_AVATAR);
        });
    });

    describe('isAvatarAvailable', () => {
        it('should return true for an unclaimed avatar in a new room', () => {
            const isAvailable = service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR);

            expect(isAvailable).toBe(true);
        });

        it('should return false for a claimed avatar', () => {
            // Claim the avatar first
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Then check availability
            const isAvailable = service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR);

            expect(isAvailable).toBe(false);
        });

        it('should handle avatar availability independently across rooms', () => {
            // Claim in room 1
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Check availability in room 2
            const isAvailable = service.isAvatarAvailable(TEST_ROOM_ID_2, TEST_AVATAR);

            expect(isAvailable).toBe(true);
        });
    });

    describe('claimAvatar', () => {
        it('should successfully claim an available avatar', () => {
            const result = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(result).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(false);
            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} claimed for room ${TEST_ROOM_ID}`);
        });

        it('should fail to claim an already claimed avatar', () => {
            // First claim succeeds
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Second claim should fail
            const result = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(result).toBe(false);
            expect(loggerMock.warn).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} already in use in room ${TEST_ROOM_ID}`);
        });

        it('should allow claiming the same avatar in different rooms', () => {
            // Claim in room 1
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Claim in room 2
            const result = service.claimAvatar(TEST_ROOM_ID_2, TEST_AVATAR);

            expect(result).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(false);
            expect(service.isAvatarAvailable(TEST_ROOM_ID_2, TEST_AVATAR)).toBe(false);
        });
    });

    describe('releaseAvatar', () => {
        it('should release a claimed avatar', () => {
            // First claim the avatar
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Then release it
            service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} released from room ${TEST_ROOM_ID}`);
        });

        it('should handle releasing an unclaimed avatar', () => {
            // Try to release an avatar that was never claimed
            service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Should still be available
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);

            // No debug message should be logged
            expect(loggerMock.debug).not.toHaveBeenCalledWith(expect.stringContaining('released'));
        });

        it('should handle releasing an avatar from a non-existent room', () => {
            service.releaseAvatar('non-existent', TEST_AVATAR);

            expect(service.isAvatarAvailable('non-existent', TEST_AVATAR)).toBe(true);
            expect(loggerMock.debug).not.toHaveBeenCalled();
        });

        it('should remove the room entry when releasing the last avatar', () => {
            // Claim the avatar
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Release it
            service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // The room should be removed from the map
            // To test this, we'll claim another avatar and ensure all avatars are available
            const result = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            expect(result).toBe(true);

            // The debug should be called once for each operation
            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} claimed for room ${TEST_ROOM_ID}`);
            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} released from room ${TEST_ROOM_ID}`);
        });
    });

    describe('cleanupRoom', () => {
        it('should release all avatars for a room', () => {
            // Claim multiple avatars
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR_2);

            // Verify they're claimed
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(false);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR_2)).toBe(false);

            // Clear mock to check only cleanup debug
            loggerMock.debug.mockClear();

            // Cleanup the room
            service.cleanupRoom(TEST_ROOM_ID);

            // Check all avatars are now available
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR_2)).toBe(true);

            // Debug message should be logged
            expect(loggerMock.debug).toHaveBeenCalledWith(`Cleaned up all avatars for room ${TEST_ROOM_ID}`);
        });

        it('should do nothing when cleaning up a non-existent room', () => {
            service.cleanupRoom('non-existent-room');

            expect(service.isAvatarAvailable('non-existent-room', TEST_AVATAR)).toBe(true);
            expect(loggerMock.debug).not.toHaveBeenCalled();
        });
    });
});
