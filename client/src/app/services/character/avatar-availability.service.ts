import { Injectable, Signal, effect, inject, signal } from '@angular/core';
import { WaitingRoomPlayer, WaitingRoomService } from '@app/services/waiting-room/waiting-room.service';
import { Avatar } from '@common/enums/avatar.enum';

@Injectable({
    providedIn: 'root',
})
export class AvatarAvailabilityService {
    private readonly waitingRoomService = inject(WaitingRoomService);
    private readonly takenAvatarsSignal = signal<Avatar[]>([]);

    readonly takenAvatars: Signal<Avatar[]> = this.takenAvatarsSignal.asReadonly();

    constructor() {
        this.trackTakenAvatars();
    }

    isAvatarTaken(avatar: Avatar): boolean {
        return this.takenAvatarsSignal().includes(avatar);
    }

    getAvatarOwner(avatar: Avatar): WaitingRoomPlayer | null {
        const players = this.waitingRoomService.players();
        const player = players.find((p) => p.avatar === avatar);
        return player || null;
    }

    private trackTakenAvatars(): void {
        // Use effect instead of computed since we're writing to a signal
        effect(() => {
            const players = this.waitingRoomService.players();
            const currentPlayerId = this.waitingRoomService.currentPlayerId();

            // Track avatars taken by other players (not the current player)
            const takenAvatars = players
                .filter((player) => player.id !== currentPlayerId)
                .map((player) => player.avatar as Avatar)
                .filter((avatar) => !!avatar);

            this.takenAvatarsSignal.set(takenAvatars);
        });
    }
}
