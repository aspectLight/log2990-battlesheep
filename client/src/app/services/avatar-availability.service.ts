import { Injectable, computed, inject } from '@angular/core';
import { AvatarStatusMap } from '@app/interfaces/player.interface';
import { CompleteLobbyParticipant } from '@app/model/participants';
import { Avatar } from '@common/enums/avatar.enum';
import { LobbyStateService } from './lobby/lobby-state.service';

@Injectable({
    providedIn: 'root',
})
export class AvatarAvailabilityService {
    readonly availableAvatars = computed(() => this.getAvailableAvatars());
    readonly avatarStatuses = computed(() => this.getAvatarStatuses());

    private readonly lobbyState = inject(LobbyStateService);

    isAvatarAvailable(avatar: Avatar): boolean {
        return this.avatarStatuses()[avatar].isAvailable;
    }

    getAvatarOwner(avatar: Avatar): CompleteLobbyParticipant | null {
        return this.avatarStatuses()[avatar].owner;
    }

    private getAvailableAvatars(): Avatar[] {
        const usedAvatars = new Set(this.lobbyState.players().map((player) => player.avatar));
        return Object.values(Avatar).filter((avatar) => !usedAvatars.has(avatar));
    }

    private getAvatarStatuses(): AvatarStatusMap {
        const players = this.lobbyState.players();
        const avatarMap = new Map<Avatar, CompleteLobbyParticipant>();

        players.forEach((player) => {
            if (player.avatar) {
                avatarMap.set(player.avatar, player);
            }
        });

        return Object.values(Avatar).reduce((acc, avatar) => {
            acc[avatar] = {
                isAvailable: !avatarMap.has(avatar),
                owner: avatarMap.get(avatar) || null,
            };
            return acc;
        }, {} as AvatarStatusMap);
    }
}
