import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { UserRoleService } from '@app/services/user/user-role.service';
import { ConnectionStatus, JoinGameResponse, JoinGameService, RoomWatchStatus } from '@app/services/waiting-room/join-game.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { Observable, Subject, takeUntil } from 'rxjs';

const FORM_FIELDS = {
    accessCode: 'accessCode',
} as const;

type LoadingState = {
    isLoading: boolean;
};

type ConnectionState = {
    isConnected: boolean;
};

@Component({
    selector: 'app-join-game-page',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './join-game-page.component.html',
    styleUrl: './join-game-page.component.scss',
})
export class JoinGamePageComponent implements OnInit, OnDestroy {
    readonly joinForm: FormGroup;
    readonly error$: Observable<string | null>;

    readonly loading = signal<LoadingState>({ isLoading: false });
    readonly isLoading = computed(() => this.loading().isLoading);

    readonly connection = signal<ConnectionState>({ isConnected: true });
    readonly isConnected = computed(() => this.connection().isConnected);

    readonly roomStatus = signal<RoomWatchStatus | null>(null);

    private readonly joinGameService = inject(JoinGameService);
    private readonly gameSessionService = inject(GameSessionService);
    private readonly router = inject(Router);
    private readonly userRoleService = inject(UserRoleService);
    private readonly destroy$ = new Subject<void>();
    private readonly watchedAccessCode = signal<string | null>(null);

    constructor() {
        this.joinForm = this.joinGameService.joinForm;
        this.error$ = this.joinGameService.error$;

        this.setupConnectionStatusSubscription();
        this.setupRoomStatusSubscription();
        this.setupFormConnectionEffect();
    }

    ngOnInit(): void {
        this.joinGameService.reconnect();
    }

    submitForm(): void {
        if (!this.canSubmitForm()) {
            return;
        }

        const accessCode = this.getAccessCode();
        console.log('accessCode', accessCode);
        this.processJoinGame(accessCode);
    }

    clearErrors(): void {
        this.joinGameService.clearError();
    }

    tryReconnect(): void {
        this.joinGameService.reconnect();
    }

    ngOnDestroy(): void {
        this.stopWatchingRoom();
        this.cleanupSubscriptions();
    }

    private canSubmitForm(): boolean {
        return this.validateForm() && this.isConnected();
    }

    private setupFormConnectionEffect(): void {
        effect(() => {
            if (this.isConnected()) {
                this.enableForm();
            } else {
                this.disableForm();
            }
        });
    }

    private setupConnectionStatusSubscription(): void {
        this.joinGameService.connectionStatus$.pipe(takeUntil(this.destroy$)).subscribe((status: ConnectionStatus) => {
            this.connection.update((current) => ({ ...current, isConnected: status.isConnected }));
        });
    }

    private disableForm(): void {
        this.joinForm.disable();
    }

    private enableForm(): void {
        this.joinForm.enable();
    }

    private setupRoomStatusSubscription(): void {
        this.joinGameService.roomStatus$.pipe(takeUntil(this.destroy$)).subscribe((status) => {
            this.roomStatus.set(status);

            this.handleRoomStatusUpdate(status);
        });
    }

    private handleRoomStatusUpdate(status: RoomWatchStatus | null): void {
        if (!status || !this.watchedAccessCode()) {
            return;
        }

        if (!status.isActive) {
            this.handleRoomEnded();
        } else if (status.isFull) {
            this.setLoading(false);
        }
    }

    private stopWatchingRoom(): void {
        if (this.watchedAccessCode()) {
            this.joinGameService.stopWatching();
        }
    }

    private cleanupSubscriptions(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private validateForm(): boolean {
        this.joinForm.markAllAsTouched();
        return this.joinForm.valid;
    }

    private getAccessCode(): string {
        return this.joinForm.get(FORM_FIELDS.accessCode)?.value ?? '';
    }

    private processJoinGame(accessCode: string): void {
        if (this.isLoading()) {
            return;
        }

        this.setLoading(true);
        this.joinGameService
            .joinGame(accessCode)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (response) => this.handleJoinGameResponse(response),
                error: () => this.setLoading(false),
                complete: () => this.setLoading(false),
            });
    }

    private handleJoinGameResponse(response: JoinGameResponse): void {
        if (response.success) {
            this.watchedAccessCode.set(response.accessCode);
            this.joinGameService.watchRoom(response.accessCode).pipe(takeUntil(this.destroy$)).subscribe();

            this.handleSuccessfulJoin(response.accessCode);
        } else {
            this.setLoading(false);
        }
    }

    private handleSuccessfulJoin(accessCode: string): void {
        this.userRoleService.setParticipant();
        this.gameSessionService.setAccessCode(accessCode);
        this.router.navigate([ROUTES.characterCreation]);
    }

    private handleRoomEnded(): void {
        this.setLoading(false);
        this.watchedAccessCode.set(null);
        this.router.navigate([ROUTES.home]);
    }

    private setLoading(isLoading: boolean): void {
        this.loading.update((current) => ({ ...current, isLoading }));
    }
}
