import { Avatar } from '@common/enums/avatar.enum';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AvatarManagerService {
    private readonly usedAvatarsMap = new Map<string, Set<Avatar>>();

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
            return false;
        }

        if (!this.usedAvatarsMap.has(roomId)) {
            this.usedAvatarsMap.set(roomId, new Set<Avatar>());
        }

        this.usedAvatarsMap.get(roomId).add(avatar);
        return true;
    }

    releaseAvatar(roomId: string, avatar: Avatar): void {
        const usedAvatars = this.usedAvatarsMap.get(roomId);

        if (usedAvatars?.has(avatar)) {
            usedAvatars.delete(avatar);

            if (usedAvatars.size === 0) {
                this.usedAvatarsMap.delete(roomId);
            }
        }
    }

    cleanupRoom(roomId: string): void {
        if (this.usedAvatarsMap.has(roomId)) {
            this.usedAvatarsMap.delete(roomId);
        }
    }
}
