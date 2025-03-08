import { Injectable, Signal, WritableSignal, effect, inject, signal } from '@angular/core';
import { WaitingRoomPlayer, WaitingRoomService } from '@app/services/waiting-room/waiting-room.service';
import { Avatar } from '@common/enums/avatar.enum';

@Injectable({
    providedIn: 'root',
})
export class AvatarAvailabilityService {
    readonly takenAvatars: Signal<Avatar[]>;

    private readonly takenAvatarsSignal: WritableSignal<Avatar[]> = signal<Avatar[]>([]);
    private readonly waitingRoomService = inject(WaitingRoomService);

    constructor() {
        this.takenAvatars = this.takenAvatarsSignal.asReadonly();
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
        effect(() => {
            const players = this.waitingRoomService.players();
            const currentPlayerId = this.waitingRoomService.currentPlayerId();

            const takenAvatars = players
                .filter((player) => player.id !== currentPlayerId)
                .map((player) => player.avatar as Avatar)
                .filter((avatar) => !!avatar);

            this.takenAvatarsSignal.set(takenAvatars);
        });
    }
}
