import { DestroyRef, Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DebugModeSocketService } from '@app/services/debug-mode-socket/debug-mode-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class DebugModeStateService implements OnDestroy {
    readonly isDebugModeEnabled = signal<boolean>(false);
    readonly canToggleDebugMode = computed(() => this.isAdmin() && this.gameState.sessionId() !== undefined);

    private readonly isAdmin = computed(() => this.gameState.myPlayerId() === this.gameState.adminId());

    private readonly destroy$ = new Subject<void>();
    private readonly isDebugModeEnabledSubject = new BehaviorSubject<boolean>(false);
    private readonly gameState = inject(GameStateService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly debugModeSocket = inject(DebugModeSocketService);
    constructor() {
        this.setupDebugModeListener();
    }

    toggleDebugMode(): void {
        if (!this.canToggleDebugMode()) {
            return;
        }

        const newState = !this.isDebugModeEnabled();
        const channelId = this.gameState.sessionId();

        if (!channelId) {
            return;
        }

        this.debugModeSocket.toggleDebugMode(channelId, newState).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }

    getDebugModeState$(): Observable<boolean> {
        return this.isDebugModeEnabledSubject.asObservable();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private setupDebugModeListener(): void {
        this.debugModeSocket
            .onDebugModeChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (event) => {
                    this.isDebugModeEnabledSubject.next(event.debugModeEnabled);
                    this.isDebugModeEnabled.set(event.debugModeEnabled);
                },
            });
    }
}
