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
    private readonly claimedAvatar = computed(() => this.claimedAvatarSignal());
    private readonly claimedAvatarSignal = signal<Avatar | null>(null);
    private readonly claimedAvatarsMap = signal<Map<Avatar, boolean>>(new Map());
    private readonly avatarStatuses = computed(() => this.getAvatarStatuses());
    private readonly destroy$ = new Subject<void>();
    private readonly lobbyState = inject(LobbyStateService);
    private readonly socketService = inject(WaitingRoomSocketService);

    constructor() {
        this.subscribeToClaimCountChanges();
    }

    reset(): void {
        this.claimedAvatarSignal.set(null);
        this.claimedAvatarsMap.set(new Map());
        this.destroy$.next();
        this.subscribeToClaimCountChanges();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    isAvatarAvailable(avatar: Avatar | null): boolean {
        const isNullAvatar = !avatar;
        const isCurrentlyClaimed = this.claimedAvatar() === avatar;
        const isClaimedByOthers = avatar ? this.claimedAvatarsMap()?.has(avatar) : false;
        const isAvailableInStatus = avatar ? this.avatarStatuses()[avatar].isAvailable : false;

        if (isNullAvatar || isCurrentlyClaimed) return true;
        if (isClaimedByOthers) return false;
        return isAvailableInStatus;
    }

    getAvatarOwner(avatar: Avatar): CompleteLobbyParticipant | null {
        return this.avatarStatuses()[avatar].owner;
    }

    async claimAvatar(roomId: string, avatar: Avatar): Promise<boolean> {
        this.setAvatarAsClaimed(avatar);

        try {
            const data = this.createClaimRequest(roomId, avatar);
            const result = await this.sendClaimRequest(data);

            if (!result) {
                this.revertAvatarClaim(avatar);
            }

            return result;
        } catch {
            this.revertAvatarClaim(avatar);
            return false;
        }
    }

    private setAvatarAsClaimed(avatar: Avatar): void {
        this.claimedAvatarSignal.set(avatar);

        const newMap = new Map(this.claimedAvatarsMap());
        newMap.set(avatar, true);
        this.claimedAvatarsMap.set(newMap);
    }

    private revertAvatarClaim(avatar: Avatar): void {
        this.claimedAvatarSignal.set(null);

        const revertMap = new Map(this.claimedAvatarsMap());
        revertMap.delete(avatar);
        this.claimedAvatarsMap.set(revertMap);
    }

    private createClaimRequest(roomId: string, avatar: Avatar): ClaimAvatarRequestDto {
        return {
            roomId,
            playerAvatar: avatar,
        };
    }

    private async sendClaimRequest(data: ClaimAvatarRequestDto): Promise<boolean> {
        const response = await firstValueFrom(this.socketService.claimAvatar(data));
        return response.success;
    }

    private subscribeToClaimCountChanges(): void {
        this.socketService
            .onAvatarClaimCountChanged()
            .pipe(takeUntil(this.destroy$))
            .subscribe(({ avatars }) => this.handleAvatarClaimCountChanged(avatars));

        this.socketService
            .onAvailableCharactersChanged()
            .pipe(takeUntil(this.destroy$))
            .subscribe(({ avatars }) => this.handleAvailableCharactersChanged(avatars));
    }

    private handleAvatarClaimCountChanged(avatars: Avatar[]): void {
        this.updateClaimedAvatarsMap(avatars);
        this.refreshLobbyPlayers();
    }

    private handleAvailableCharactersChanged(avatars: Avatar[]): void {
        this.updateClaimedAvatarsMap(avatars);
        this.refreshLobbyPlayers();
    }

    private refreshLobbyPlayers(): void {
        this.lobbyState.updatePlayers([...this.lobbyState.players()]);
    }

    private updateClaimedAvatarsMap(availableAvatars: Avatar[]): void {
        const allAvatars = new Set(Object.values(Avatar));
        const availableSet = new Set(availableAvatars);
        const newClaimedMap = new Map<Avatar, boolean>();

        allAvatars.forEach((avatar) => {
            if (!availableSet.has(avatar)) {
                newClaimedMap.set(avatar, true);
            }
        });

        this.claimedAvatarsMap.set(newClaimedMap);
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
        const claimedAvatarsMap = this.claimedAvatarsMap();

        return Object.values(Avatar).reduce((acc, avatar) => {
            const isAvailable = (!avatarMap.has(avatar) && !claimedAvatarsMap.has(avatar)) || avatar === claimedAvatar;

            acc[avatar] = {
                isAvailable,
                owner: avatarMap.get(avatar) ?? null,
            };
            return acc;
        }, {} as AvatarStatusMap);
    }
}
