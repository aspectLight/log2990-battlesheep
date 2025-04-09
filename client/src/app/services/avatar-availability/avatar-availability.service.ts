import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { AvatarStatusMap } from '@app/types/lobby.type';
import { ClaimAvatarRequestDto } from '@common/dtos/room-event.dto';
import { Avatar } from '@common/enums/avatar.enum';
import { Subject, firstValueFrom, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AvatarAvailabilityService implements OnDestroy {
    readonly availableAvatars = computed(() => this.getAvailableAvatars());
    readonly avatarStatuses = computed(() => this.getAvatarStatuses());
    readonly claimedAvatar = computed(() => this.claimedAvatarSignal());

    private readonly claimedAvatarSignal = signal<Avatar | null>(null);

    private readonly destroy$ = new Subject<void>();
    private readonly lobbyState = inject(LobbyStateService);
    private readonly socketService = inject(WaitingRoomSocketService);

    constructor() {
        this.subscribeToClaimCountChanges();
    }

    reset(): void {
        this.claimedAvatarSignal.set(null);
        this.destroy$.next();
        this.subscribeToClaimCountChanges();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    isAvatarAvailable(avatar: Avatar | null): boolean {
        if (avatar === null) {
            return true;
        }

        if (this.claimedAvatar() === avatar) {
            return true;
        }

        return this.avatarStatuses()[avatar].isAvailable;
    }

    getAvatarOwner(avatar: Avatar): CompleteLobbyParticipant | null {
        return this.avatarStatuses()[avatar].owner;
    }

    async claimAvatar(roomId: string, avatar: Avatar): Promise<boolean> {
        try {
            const data = this.createClaimRequest(roomId, avatar);
            return await this.sendClaimRequest(data, avatar);
        } catch (error) {
            return false;
        }
    }

    private createClaimRequest(roomId: string, avatar: Avatar): ClaimAvatarRequestDto {
        return {
            roomId,
            playerAvatar: avatar,
        };
    }

    private async sendClaimRequest(data: ClaimAvatarRequestDto, avatar: Avatar): Promise<boolean> {
        const response = await firstValueFrom(this.socketService.claimAvatar(data));

        if (response.success) {
            this.claimedAvatarSignal.set(avatar);
            return true;
        }

        return false;
    }
    private subscribeToClaimCountChanges(): void {
        this.socketService.onAvatarClaimCountChanged().pipe(takeUntil(this.destroy$)).subscribe();
    }

    private getAvailableAvatars(): Avatar[] {
        const usedAvatars = new Set<Avatar>();

        this.lobbyState.players().forEach((player) => {
            if (player.avatar) {
                usedAvatars.add(player.avatar);
            }
        });

        const claimedAvatar = this.claimedAvatar();

        return Object.values(Avatar).filter((avatar) => !usedAvatars.has(avatar) || avatar === claimedAvatar);
    }

    private getAvatarStatuses(): AvatarStatusMap {
        const players = this.lobbyState.players();
        const avatarMap = this.buildAvatarOwnerMap(players);
        const claimedAvatar = this.claimedAvatar();

        return this.buildAvatarStatusMap(avatarMap, claimedAvatar);
    }

    private buildAvatarOwnerMap(players: CompleteLobbyParticipant[]): Map<Avatar, CompleteLobbyParticipant> {
        const avatarMap = new Map<Avatar, CompleteLobbyParticipant>();

        players.forEach((player) => {
            if (player.avatar) {
                avatarMap.set(player.avatar, player);
            }
        });

        return avatarMap;
    }

    private buildAvatarStatusMap(avatarMap: Map<Avatar, CompleteLobbyParticipant>, claimedAvatar: Avatar | null): AvatarStatusMap {
        return Object.values(Avatar).reduce((acc, avatar) => {
            const isAvailable = !avatarMap.has(avatar) || avatar === claimedAvatar;

            acc[avatar] = {
                isAvailable,
                owner: avatarMap.get(avatar) || null,
            };
            return acc;
        }, {} as AvatarStatusMap);
    }
}
