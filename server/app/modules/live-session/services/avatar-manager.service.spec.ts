import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AvatarManagerService } from './avatar-manager.service';

describe('AvatarManagerService', () => {
    let service: AvatarManagerService;
    let logger: Logger;
    const testRoomId = 'test-room';
    const testRoomId2 = 'test-room-2';
    const testAvatar = Avatar.BlueArcher;
    const testAvatar2 = Avatar.BluePawn;
    const totalAvatars = Object.values(Avatar).length;

    beforeEach(async () => {
        const loggerMock = {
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
        logger = module.get<Logger>(Logger);
    });

    describe('getAvailableAvatars', () => {
        it('should return all avatars for new room', () => {
            const avatars = service.getAvailableAvatars(testRoomId);
            expect(avatars.length).toBe(totalAvatars);
            expect(avatars).toContain(testAvatar);
        });

        it('should not return claimed avatars', () => {
            service.claimAvatar(testRoomId, testAvatar);
            const avatars = service.getAvailableAvatars(testRoomId);
            expect(avatars.length).toBe(totalAvatars - 1);
            expect(avatars).not.toContain(testAvatar);
        });

        it('should handle avatars across different rooms', () => {
            service.claimAvatar(testRoomId, testAvatar);
            const avatars = service.getAvailableAvatars(testRoomId2);
            expect(avatars.length).toBe(totalAvatars);
            expect(avatars).toContain(testAvatar);
        });
    });

    describe('isAvatarAvailable', () => {
        it('should return true for unclaimed avatar', () => {
            expect(service.isAvatarAvailable(testRoomId, testAvatar)).toBe(true);
        });

        it('should return false for claimed avatar', () => {
            service.claimAvatar(testRoomId, testAvatar);
            expect(service.isAvatarAvailable(testRoomId, testAvatar)).toBe(false);
        });

        it('should handle availability across different rooms', () => {
            service.claimAvatar(testRoomId, testAvatar);
            expect(service.isAvatarAvailable(testRoomId2, testAvatar)).toBe(true);
        });
    });

    describe('claimAvatar', () => {
        it('should claim available avatar', () => {
            const result = service.claimAvatar(testRoomId, testAvatar);
            expect(result).toBe(true);
            expect(logger.debug).toHaveBeenCalled();
        });

        it('should not claim already claimed avatar', () => {
            service.claimAvatar(testRoomId, testAvatar);
            const result = service.claimAvatar(testRoomId, testAvatar);
            expect(result).toBe(false);
            expect(logger.warn).toHaveBeenCalled();
        });

        it('should allow claiming same avatar in different rooms', () => {
            service.claimAvatar(testRoomId, testAvatar);
            const result = service.claimAvatar(testRoomId2, testAvatar);
            expect(result).toBe(true);
        });
    });

    describe('releaseAvatar', () => {
        it('should release claimed avatar', () => {
            service.claimAvatar(testRoomId, testAvatar);
            service.releaseAvatar(testRoomId, testAvatar);
            expect(service.isAvatarAvailable(testRoomId, testAvatar)).toBe(true);
            expect(logger.debug).toHaveBeenCalled();
        });

        it('should handle releasing unclaimed avatar', () => {
            service.releaseAvatar(testRoomId, testAvatar);
            expect(service.isAvatarAvailable(testRoomId, testAvatar)).toBe(true);
        });

        it('should handle releasing avatar from non-existent room', () => {
            service.releaseAvatar('non-existent', testAvatar);
            expect(service.isAvatarAvailable('non-existent', testAvatar)).toBe(true);
        });
    });

    describe('cleanupRoom', () => {
        it('should release all avatars for a room', () => {
            service.claimAvatar(testRoomId, testAvatar);
            service.claimAvatar(testRoomId, testAvatar2);
            service.cleanupRoom(testRoomId);
            expect(service.isAvatarAvailable(testRoomId, testAvatar)).toBe(true);
            expect(service.isAvatarAvailable(testRoomId, testAvatar2)).toBe(true);
            expect(logger.debug).toHaveBeenCalled();
        });

        it('should handle cleaning up non-existent room', () => {
            service.cleanupRoom('non-existent');
            expect(service.isAvatarAvailable('non-existent', testAvatar)).toBe(true);
        });
    });
});
