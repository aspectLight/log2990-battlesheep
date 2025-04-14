import { computed, Injectable, Signal, signal } from '@angular/core';
import { RoomStatusType } from '@app/enums/session.enum';

@Injectable({
    providedIn: 'root',
})
export class RoomStatusService {
    readonly isRoomFull: Signal<boolean> = computed(() => this.roomStatusTypeSignal() === RoomStatusType.Full);
    readonly isRoomLocked: Signal<boolean> = computed(() => this.roomStatusTypeSignal() === RoomStatusType.Locked);
    readonly isRoomAvailable: Signal<boolean> = computed(() => this.roomStatusTypeSignal() === null);
    private readonly roomStatusTypeSignal = signal<RoomStatusType | null>(null);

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
