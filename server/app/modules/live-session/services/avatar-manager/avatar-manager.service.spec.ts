import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { AvatarManagerService } from './avatar-manager.service';

describe('AvatarManagerService', () => {
    let service: AvatarManagerService;

    const TEST_ROOM_ID = 'test-room';
    const TEST_ROOM_ID_2 = 'test-room-2';
    const TEST_AVATAR = Avatar.BlueArcher;
    const TEST_AVATAR_2 = Avatar.RedPawn;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [AvatarManagerService],
        }).compile();

        service = module.get<AvatarManagerService>(AvatarManagerService);
    });

    describe('getAvailableAvatars', () => {
        it('should return all avatars for a new room', () => {
            const allAvatars = Object.values(Avatar);
            const avatars = service.getAvailableAvatars(TEST_ROOM_ID);

            expect(avatars).not.toBeNull();
            expect(avatars.length).toBe(allAvatars.length);
            expect(avatars).toContain(TEST_AVATAR);
            expect(avatars).toContain(TEST_AVATAR_2);
        });

        it('should not return claimed avatars', () => {
            const allAvatars = Object.values(Avatar);
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            const avatars = service.getAvailableAvatars(TEST_ROOM_ID);

            expect(avatars.length).toBe(allAvatars.length - 1);
            expect(avatars).not.toContain(TEST_AVATAR);
            expect(avatars).toContain(TEST_AVATAR_2);
        });

        it('should handle avatars independently across different rooms', () => {
            const allAvatars = Object.values(Avatar);
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            const avatars = service.getAvailableAvatars(TEST_ROOM_ID_2);

            expect(avatars.length).toBe(allAvatars.length);
            expect(avatars).toContain(TEST_AVATAR);
        });
    });

    describe('isAvatarAvailable', () => {
        it('should return true for an unclaimed avatar in a new room', () => {
            const result = service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR);
            expect(result).toBe(true);
        });

        it('should return false for a claimed avatar', () => {
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            const result = service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR);
            expect(result).toBe(false);
        });

        it('should handle avatar availability independently across rooms', () => {
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            const result = service.isAvatarAvailable(TEST_ROOM_ID_2, TEST_AVATAR);
            expect(result).toBe(true);
        });
    });

    describe('claimAvatar', () => {
        it('should successfully claim an available avatar', () => {
            const result = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(result).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(false);
        });

        it('should fail to claim an already claimed avatar', () => {
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            const result = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(result).toBe(false);
        });

        it('should allow claiming the same avatar in different rooms', () => {
            const result1 = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            const result2 = service.claimAvatar(TEST_ROOM_ID_2, TEST_AVATAR);

            expect(result1).toBe(true);
            expect(result2).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(false);
            expect(service.isAvatarAvailable(TEST_ROOM_ID_2, TEST_AVATAR)).toBe(false);
        });
    });

    describe('releaseAvatar', () => {
        it('should release a claimed avatar', () => {
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
        });

        it('should handle releasing an unclaimed avatar', () => {
            service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);
            
            // Verify the service doesn't throw an error
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
        });

        it('should handle releasing an avatar from a non-existent room', () => {
            service.releaseAvatar('non-existent-room', TEST_AVATAR);
            
            // Verify the service doesn't throw an error
            expect(service.isAvatarAvailable('non-existent-room', TEST_AVATAR)).toBe(true);
        });

        it('should remove the room entry when releasing the last avatar', () => {
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);
            
            // Claim again to verify the room was removed and recreated
            const result = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            expect(result).toBe(true);
        });
    });

    describe('cleanupRoom', () => {
        it('should release all avatars for a room', () => {
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR_2);

            service.cleanupRoom(TEST_ROOM_ID);

            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR_2)).toBe(true);
        });

        it('should do nothing when cleaning up a non-existent room', () => {
            service.cleanupRoom('non-existent-room');
            // Verify no error is thrown
            expect(true).toBe(true);
        });
    });
});
