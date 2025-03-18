import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AvatarManagerService } from './avatar-manager.service';

// Create a mock logger class
class MockLogger {
    static instances: MockLogger[] = [];
    log = jest.fn();
    error = jest.fn();
    warn = jest.fn();
    debug = jest.fn();
    verbose = jest.fn();

    constructor() {
        MockLogger.instances.push(this);
    }
}

describe('AvatarManagerService', () => {
    let service: AvatarManagerService;

    // Test constants
    const TEST_ROOM_ID = 'test-room';
    const TEST_ROOM_ID_2 = 'test-room-2';
    const TEST_AVATAR = Avatar.BlueArcher;
    const TEST_AVATAR_2 = Avatar.RedPawn;

    // Count only the actual enum values, not the reverse mappings
    const TOTAL_AVATARS = Object.keys(Avatar).filter((key) => isNaN(Number(key))).length;

    beforeEach(async () => {
        // Reset mock logger instances
        MockLogger.instances = [];

        // Replace the Logger with our mock logger implementation
        jest.spyOn(Logger, 'prototype', 'get').mockImplementation(() => new MockLogger());

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AvatarManagerService,
                {
                    provide: Logger,
                    useClass: MockLogger,
                },
            ],
        }).compile();

        service = module.get<AvatarManagerService>(AvatarManagerService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('getAvailableAvatars', () => {
        it('should return all avatars for a new room', () => {
            const result = service.getAvailableAvatars(TEST_ROOM_ID);
            expect(result.length).toBe(TOTAL_AVATARS);
        });

        it('should return only available avatars after some are claimed', () => {
            // Claim an avatar first
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Get available avatars
            const result = service.getAvailableAvatars(TEST_ROOM_ID);

            // Verify the correct number remains
            expect(result.length).toBe(TOTAL_AVATARS - 1);
            // Verify the claimed one is not included
            expect(result.includes(TEST_AVATAR)).toBe(false);
        });
    });

    describe('isAvatarAvailable', () => {
        it('should return true for all avatars in a new room', () => {
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR_2)).toBe(true);
        });

        it('should return false for claimed avatars', () => {
            // Claim an avatar
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Check availability
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(false);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR_2)).toBe(true);
        });
    });

    describe('claimAvatar', () => {
        it('should successfully claim an available avatar', () => {
            const result = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            expect(result).toBe(true);
        });

        it('should fail to claim an already claimed avatar', () => {
            // First claim succeeds
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Second claim fails
            const result = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            expect(result).toBe(false);

            // Verify warning was logged
            const mockLoggerInstance = MockLogger.instances[0];
            expect(mockLoggerInstance.warn).toHaveBeenCalledWith(expect.stringContaining(`Avatar ${TEST_AVATAR} already in use`));
        });

        it('should track avatars separately per room', () => {
            // Claim avatar in first room
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Claim same avatar in second room
            const result = service.claimAvatar(TEST_ROOM_ID_2, TEST_AVATAR);

            // Should succeed - different rooms don't interfere
            expect(result).toBe(true);
        });
    });

    describe('releaseAvatar', () => {
        it('should successfully release a claimed avatar', () => {
            // First claim the avatar
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Then release it
            const result = service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Verify release success
            expect(result).toBe(true);

            // Verify it's available again
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
        });

        it('should do nothing when releasing an unclaimed avatar', () => {
            // Release without claiming first
            const result = service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            // Should return false - nothing to release
            expect(result).toBe(false);
        });
    });

    describe('cleanupRoom', () => {
        it('should remove all claimed avatars for a room', () => {
            // Claim multiple avatars
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR_2);

            // Cleanup the room
            service.cleanupRoom(TEST_ROOM_ID);

            // Verify all avatars are available again
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR_2)).toBe(true);
        });
    });
});
