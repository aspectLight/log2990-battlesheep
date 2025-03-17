import { Avatar } from '@common/enums/avatar.enum';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Service for managing avatar allocation and availability
 */
@Injectable()
export class AvatarManagerService {
    private readonly usedAvatarsMap = new Map<string, Set<Avatar>>();

    constructor(private readonly logger: Logger) {}

    /**
     * Get all available avatars for a room
     */
    getAvailableAvatars(roomId: string): Avatar[] {
        const usedAvatars = this.usedAvatarsMap.get(roomId) || new Set<Avatar>();

        // In TypeScript enums, keys are also stored as values, causing duplicates
        // We want only the enum values, not the keys
        const allAvatars: Avatar[] = [];
        for (const avatar in Avatar) {
            if (isNaN(Number(avatar))) {
                allAvatars.push(Avatar[avatar] as unknown as Avatar);
            }
        }

        return allAvatars.filter((avatar) => !usedAvatars.has(avatar));
    }

    /**
     * Check if an avatar is available in a room
     */
    isAvatarAvailable(roomId: string, avatar: Avatar): boolean {
        const usedAvatars = this.usedAvatarsMap.get(roomId) || new Set<Avatar>();
        return !usedAvatars.has(avatar);
    }

    /**
     * Claim an avatar for a room
     */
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

    /**
     * Release an avatar when a player leaves
     */
    releaseAvatar(roomId: string, avatar: Avatar): boolean {
        const usedAvatars = this.usedAvatarsMap.get(roomId);

        if (!usedAvatars) {
            return false;
        }

        if (!usedAvatars.has(avatar)) {
            return false;
        }

        usedAvatars.delete(avatar);
        this.logger.debug(`Avatar ${avatar} released from room ${roomId}`);

        if (usedAvatars.size === 0) {
            this.usedAvatarsMap.delete(roomId);
        }

        return true;
    }

    /**
     * Clean up all avatars for a room
     */
    cleanupRoom(roomId: string): void {
        if (this.usedAvatarsMap.has(roomId)) {
            this.usedAvatarsMap.delete(roomId);
            this.logger.debug(`Cleaned up all avatars for room ${roomId}`);
        }
    }
}
