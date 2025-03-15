import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PlayerEventType, PositionUpdateType } from '../events/types/player.event-type';
import { GridCoordinate } from '../models/coordinates.model';
import { AvatarManagerService } from './avatar-manager.service';
import { EventBusService } from './event-bus.service';

describe('AvatarManagerService', () => {
    let service: AvatarManagerService;
    let logger: jest.Mocked<Logger>;
    let eventBus: jest.Mocked<EventBusService>;
    let loggerSpy: jest.SpyInstance;
    const testRoomId = 'test-room';
    const testRoomId2 = 'test-room-2';
    const testAvatar = Avatar.BlueArcher;
    const testAvatar2 = Avatar.BlueArcher;

    beforeEach(async () => {
        const loggerMock = {
            debug: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        const eventBusMock = {
            emit: jest.fn(),
            on: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AvatarManagerService,
                {
                    provide: 'logger',
                    useFactory: () => loggerMock,
                },
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
            ],
        }).compile();

        service = module.get<AvatarManagerService>(AvatarManagerService);
        logger = module.get('logger');
        eventBus = module.get(EventBusService);
        loggerSpy = jest.spyOn(Logger.prototype, 'debug');
    });

    afterEach(() => {
        service.cleanupRoom(testRoomId);
        service.cleanupRoom(testRoomId2);
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('getAvailableAvatars', () => {
        it('should return all avatars for a new room', () => {
            const avatars = service.getAvailableAvatars(testRoomId);
            const allAvatars = Object.values(Avatar).filter((v) => typeof v === 'number');
            expect(avatars.length).toBe(allAvatars.length);
            expect(avatars).toEqual(expect.arrayContaining(allAvatars));
        });

        it('should not return claimed avatars', () => {
            service.claimAvatar(testRoomId, testAvatar);
            const avatars = service.getAvailableAvatars(testRoomId);
            expect(avatars).not.toContain(testAvatar);
            expect(avatars.length).toBe(Object.values(Avatar).filter((v) => typeof v === 'number').length - 1);
        });

        it('should handle multiple claimed avatars', () => {
            service.claimAvatar(testRoomId, testAvatar);
            service.claimAvatar(testRoomId, testAvatar2);
            const avatars = service.getAvailableAvatars(testRoomId);
            expect(avatars).not.toContain(testAvatar);
            expect(avatars).not.toContain(testAvatar2);
            expect(avatars.length).toBe(Object.values(Avatar).filter((v) => typeof v === 'number').length - 2);
        });

        it('should handle avatars in different rooms independently', () => {
            service.claimAvatar(testRoomId, testAvatar);
            const avatars = service.getAvailableAvatars(testRoomId2);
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
        it('should successfully claim available avatar', () => {
            expect(service.claimAvatar(testRoomId, testAvatar)).toBe(true);
            expect(service.isAvatarAvailable(testRoomId, testAvatar)).toBe(false);
            expect(loggerSpy).toHaveBeenCalledWith(`Avatar ${testAvatar} claimed for room ${testRoomId}`);
        });

        it('should fail to claim already claimed avatar', () => {
            const warnSpy = jest.spyOn(Logger.prototype, 'warn');
            service.claimAvatar(testRoomId, testAvatar);
            expect(service.claimAvatar(testRoomId, testAvatar)).toBe(false);
            expect(warnSpy).toHaveBeenCalledWith(`Avatar ${testAvatar} already in use in room ${testRoomId}`);
        });

        it('should allow claiming same avatar in different rooms', () => {
            expect(service.claimAvatar(testRoomId, testAvatar)).toBe(true);
            expect(service.claimAvatar(testRoomId2, testAvatar)).toBe(true);
        });
    });

    describe('releaseAvatar', () => {
        it('should release claimed avatar', () => {
            service.claimAvatar(testRoomId, testAvatar);
            service.releaseAvatar(testRoomId, testAvatar);
            expect(service.isAvatarAvailable(testRoomId, testAvatar)).toBe(true);
            expect(loggerSpy).toHaveBeenCalledWith(`Avatar ${testAvatar} released from room ${testRoomId}`);
        });

        it('should handle releasing unclaimed avatar', () => {
            service.releaseAvatar(testRoomId, testAvatar);
            expect(service.isAvatarAvailable(testRoomId, testAvatar)).toBe(true);
        });

        it('should cleanup room when last avatar is released', () => {
            service.claimAvatar(testRoomId, testAvatar);
            service.releaseAvatar(testRoomId, testAvatar);
            expect(service.getAvailableAvatars(testRoomId).length).toBe(Object.values(Avatar).filter((v) => typeof v === 'number').length);
        });

        it('should not affect other rooms when releasing avatar', () => {
            service.claimAvatar(testRoomId, testAvatar);
            service.claimAvatar(testRoomId2, testAvatar);
            service.releaseAvatar(testRoomId, testAvatar);
            expect(service.isAvatarAvailable(testRoomId2, testAvatar)).toBe(false);
        });
    });

    describe('cleanupRoom', () => {
        it('should remove all claimed avatars', () => {
            service.claimAvatar(testRoomId, testAvatar);
            service.claimAvatar(testRoomId, testAvatar2);
            service.cleanupRoom(testRoomId);
            expect(service.isAvatarAvailable(testRoomId, testAvatar)).toBe(true);
            expect(service.isAvatarAvailable(testRoomId, testAvatar2)).toBe(true);
            expect(loggerSpy).toHaveBeenCalledWith(`Cleaned up all avatars for room ${testRoomId}`);
        });

        it('should handle cleaning up empty room', () => {
            service.cleanupRoom(testRoomId);
            expect(service.getAvailableAvatars(testRoomId).length).toBe(Object.values(Avatar).filter((v) => typeof v === 'number').length);
        });

        it('should not affect other rooms', () => {
            service.claimAvatar(testRoomId, testAvatar);
            service.claimAvatar(testRoomId2, testAvatar2);
            service.cleanupRoom(testRoomId);
            expect(service.isAvatarAvailable(testRoomId2, testAvatar2)).toBe(false);
        });
    });

    it('should update avatar position', () => {
        const channelId = 'test-channel';
        const playerId = 'test-player';
        const position: GridCoordinate = { row: 0, col: 0 };

        service.updateAvatarPosition(channelId, playerId, position);

        expect(eventBus.emit).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, {
            channelId,
            playerId,
            positionUpdate: position,
            updateType: PositionUpdateType.Movement,
        });
        expect(logger.debug).toHaveBeenCalledWith(`Updated avatar position for player ${playerId} in channel ${channelId}`);
    });

    it('should get avatar position', () => {
        const channelId = 'test-channel';
        const playerId = 'test-player';
        const position: GridCoordinate = { row: 0, col: 0 };

        service.updateAvatarPosition(channelId, playerId, position);
        const result = service.getAvatarPosition(channelId, playerId);

        expect(result).toEqual(position);
        expect(logger.debug).toHaveBeenCalledWith(`Retrieved avatar position for player ${playerId} in channel ${channelId}`);
    });

    it('should handle non-existent avatar position', () => {
        const channelId = 'test-channel';
        const playerId = 'non-existent';
        const result = service.getAvatarPosition(channelId, playerId);

        expect(result).toBeUndefined();
        expect(logger.warn).toHaveBeenCalledWith(`No avatar position found for player ${playerId} in channel ${channelId}`);
    });

    it('should clear avatar position', () => {
        const channelId = 'test-channel';
        const playerId = 'test-player';
        const position: GridCoordinate = { row: 0, col: 0 };

        service.updateAvatarPosition(channelId, playerId, position);
        service.clearAvatarPosition(channelId, playerId);

        const result = service.getAvatarPosition(channelId, playerId);
        expect(result).toBeUndefined();
        expect(logger.debug).toHaveBeenCalledWith(`Cleared avatar position for player ${playerId} in channel ${channelId}`);
    });
});
