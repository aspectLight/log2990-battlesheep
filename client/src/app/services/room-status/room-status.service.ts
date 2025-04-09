import { computed, Injectable, Signal, signal } from '@angular/core';
import { RoomStatusType } from '@app/enums/session.enum';

@Injectable({
    providedIn: 'root',
})
export class RoomStatusService {
    readonly roomStatusType: Signal<RoomStatusType | null>;
    readonly isRoomFull: Signal<boolean>;
    readonly isRoomLocked: Signal<boolean>;
    readonly isRoomAvailable: Signal<boolean>;

    private readonly roomStatusTypeSignal = signal<RoomStatusType | null>(null);

    constructor() {
        this.roomStatusType = computed(() => this.roomStatusTypeSignal());
        this.isRoomFull = computed(() => this.roomStatusTypeSignal() === RoomStatusType.Full);
        this.isRoomLocked = computed(() => this.roomStatusTypeSignal() === RoomStatusType.Locked);
        this.isRoomAvailable = computed(() => this.roomStatusTypeSignal() === null);
    }

    setRoomStatus(status: RoomStatusType | null): void {
        if (status === RoomStatusType.Locked && this.isRoomFull()) {
            return;
        }
        this.roomStatusTypeSignal.set(status);
    }

    clearRoomStatus(): void {
        this.roomStatusTypeSignal.set(null);
    }
}
