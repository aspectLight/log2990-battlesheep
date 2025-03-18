import { Avatar } from '@common/enums/avatar.enum';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class AvatarManagerService {
    private readonly logger = new Logger(AvatarManagerService.name);
    private readonly usedAvatarsMap = new Map<string, Set<Avatar>>();

    constructor() {}

    getAvailableAvatars(roomId: string): Avatar[] {
        const usedAvatars = this.usedAvatarsMap.get(roomId) || new Set<Avatar>();

        const allAvatars = Object.values(Avatar).filter((value) => typeof value === 'number') as Avatar[];

        return allAvatars.filter((avatar) => !usedAvatars.has(avatar));
    }

    isAvatarAvailable(roomId: string, avatar: Avatar): boolean {
        const usedAvatars = this.usedAvatarsMap.get(roomId) || new Set<Avatar>();
        return !usedAvatars.has(avatar);
    }

    claimAvatar(roomId: string, avatar: Avatar): boolean {
        if (!this.isAvatarAvailable(roomId, avatar)) {
            this.logger.warn(`Avatar ${avatar} already in use in room ${roomId}`);
            return false;
        }

        if (!this.usedAvatarsMap.has(roomId)) {
            this.usedAvatarsMap.set(roomId, new Set<Avatar>());
        }

        this.usedAvatarsMap.get(roomId).add(avatar);
        this.logger.debug(`Avatar ${avatar} claimed for room ${roomId}`);
        return true;
    }

    releaseAvatar(roomId: string, avatar: Avatar): boolean {
        const usedAvatars = this.usedAvatarsMap.get(roomId);

        if (!usedAvatars || !usedAvatars.has(avatar)) {
            return false;
        }

        usedAvatars.delete(avatar);
        this.logger.debug(`Avatar ${avatar} released from room ${roomId}`);

        // If this was the last avatar, remove the room entry
        if (usedAvatars.size === 0) {
            this.usedAvatarsMap.delete(roomId);
        }

        return true;
    }

    cleanupRoom(roomId: string): void {
        if (this.usedAvatarsMap.has(roomId)) {
            this.usedAvatarsMap.delete(roomId);
            this.logger.debug(`Cleaned up all avatars for room ${roomId}`);
        }
    }
}
