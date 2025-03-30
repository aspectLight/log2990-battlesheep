import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AvatarManagerService } from './avatar-manager.service';

describe('AvatarManagerService', () => {
    let service: AvatarManagerService;
    let loggerMock: jest.Mocked<Logger>;

    const TEST_ROOM_ID = 'test-room';
    const TEST_ROOM_ID_2 = 'test-room-2';
    const TEST_AVATAR = Avatar.BlueArcher;
    const TEST_AVATAR_2 = Avatar.RedPawn;

    const TOTAL_AVATARS = Object.keys(Avatar).filter((key) => isNaN(Number(key))).length;

    beforeEach(async () => {
        jest.clearAllMocks();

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
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            const avatars = service.getAvailableAvatars(TEST_ROOM_ID);

            expect(avatars.length).toBe(TOTAL_AVATARS - 1);
            expect(avatars).not.toContain(TEST_AVATAR);
            expect(avatars).toContain(TEST_AVATAR_2);
        });

        it('should handle avatars independently across different rooms', () => {
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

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

            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} claimed for room ${TEST_ROOM_ID}`);
        });

        it('should fail to claim an already claimed avatar', () => {
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            const result = service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(result).toBe(false);
            expect(loggerMock.warn).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} already in use in room ${TEST_ROOM_ID}`);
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

            const result = service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(result).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} released from room ${TEST_ROOM_ID}`);
        });

        it('should handle releasing an unclaimed avatar', () => {
            const result = service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(result).toBe(false);
        });

        it('should handle releasing an avatar from a non-existent room', () => {
            const result = service.releaseAvatar('non-existent-room', TEST_AVATAR);

            expect(result).toBe(false);
        });

        it('should remove the room entry when releasing the last avatar', () => {
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);

            service.releaseAvatar(TEST_ROOM_ID, TEST_AVATAR);

            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} claimed for room ${TEST_ROOM_ID}`);
            expect(loggerMock.debug).toHaveBeenCalledWith(`Avatar ${TEST_AVATAR} released from room ${TEST_ROOM_ID}`);
        });
    });

    describe('cleanupRoom', () => {
        it('should release all avatars for a room', () => {
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR);
            service.claimAvatar(TEST_ROOM_ID, TEST_AVATAR_2);

            service.cleanupRoom(TEST_ROOM_ID);

            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR)).toBe(true);
            expect(service.isAvatarAvailable(TEST_ROOM_ID, TEST_AVATAR_2)).toBe(true);

            expect(loggerMock.debug).toHaveBeenCalledWith(`Cleaned up all avatars for room ${TEST_ROOM_ID}`);
        });

        it('should do nothing when cleaning up a non-existent room', () => {
            service.cleanupRoom('non-existent-room');
        });
    });
});
