import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AvatarManagerService } from './avatar-manager.service';

describe('AvatarManagerService', () => {
    let service: AvatarManagerService;
    let loggerMock: jest.Mocked<Logger>;

    // Test constants
    const TEST_ROOM_ID = 'test-room';
    const TEST_ROOM_ID_2 = 'test-room-2';
    const TEST_AVATAR = Avatar.BlueArcher;
    const TEST_AVATAR_2 = Avatar.RedPawn;

    // Count only the actual enum values, not the reverse mappings
    const TOTAL_AVATARS = Object.keys(Avatar).filter((key) => isNaN(Number(key))).length;

    beforeEach(async () => {
        // Reset mocks before each test
        jest.clearAllMocks();

        // Create a proper mock for the logger with all methods
        loggerMock = {
            log: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
            verbose: jest.fn(),
        } as unknown as jest.Mocked<Logger>;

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

            const avatars = service.getAvailableAvatars(TEST_ROOM_ID);

            expect(avatars.length).toBe(TOTAL_AVATARS - 1);
            expect(avatars).not.toContain(TEST_AVATAR);
            expect(avatars).toContain(TEST_AVATAR_2);
        });

        it('should handle avatars independently across different rooms', () => {
            // Claim an avatar in one room
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Check that it's still available in another room
            const avatars = service.getAvailableAvatars(TEST_ROOM_ID_2);

            expect(avatars.length).toBe(TOTAL_AVATARS);
            expect(avatars).toContain(TEST_AVATAR);
        });
    });

    describe('isAvatarAvailable', () => {
        it('should return true for an unclaimed avatar in a new room', () => {
            const result = service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR);
            expect(result).toBe(true);
        });

        it('should return false for a claimed avatar', () => {
            // Claim the avatar first
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            const result = service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR);
            expect(result).toBe(false);
        });

        it('should handle avatar availability independently across rooms', () => {
            // Claim in first room
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Check availability in second room
            const result = service.isAvatarAvailable(TEST_ROOM_ID_2, TEST_AVATAR);
            expect(result).toBe(true);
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
            // Claim it once
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Try to claim it again
            const result = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(result).toBe(false);
            expect(loggerMock.warn).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} already in use in room ${TEST_ROOM_ID}`);
        });

        it('should allow claiming the same avatar in different rooms', () => {
            // Claim in first room
            const result1 = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Claim in second room
            const result2 = service.claimAvatar(TEST_ROOM_ID_2, TEST_AVATAR);

            expect(result1).toBe(true);
            expect(result2).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(false);
            expect(service.isAvatarAvailable(TEST_ROOM_ID_2, TEST_AVATAR)).toBe(false);
        });
    });

    describe('releaseAvatar', () => {
        it('should release a claimed avatar', () => {
            // Claim it first
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Verify it's claimed
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(false);

            // Then release it
            service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Check it's available again
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} released from room ${TEST_ROOM_ID}`);
        });

        it('should do nothing when releasing an unclaimed avatar', () => {
            // Verify initial state
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);

            // Try to release an unclaimed avatar
            service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Should still be available
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
        });

        it('should do nothing when releasing from a non-existent room', () => {
            service.releaseAvatar('non-existent-room', TEST_AVATAR);
            // Just verify no error is thrown
        });

        it('should remove the room entry when releasing the last avatar', () => {
            // Claim it first
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Release it (should be the only avatar in the room)
            service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // The debug should be called once for each operation
            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} claimed for room ${TEST_ROOM_ID}`);
            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} released from room ${TEST_ROOM_ID}`);

            // Should be available again
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
        });

        it('should return false when releasing an avatar that is not in the room', () => {
            // Claim a different avatar to create the room
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Try to release a different avatar that wasn't claimed
            const result = service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR_2);

            expect(result).toBe(false);
        });
    });

    describe('cleanupRoom', () => {
        it('should release all avatars for a room', () => {
            // Claim some avatars
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR_2);

            // Clean up the room
            service.cleanupRoom(TEST_ROOM_ID);

            // All avatars should be available again
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR_2)).toBe(true);

            // Debug message should be logged
            expect(loggerMock.debug).toHaveBeenCalledWith(`Cleaned up all avatars for room ${TEST_ROOM_ID}`);
        });

        it('should do nothing when cleaning up a non-existent room', () => {
            service.cleanupRoom('non-existent-room');
            // No error should be thrown
        });
    });
});
