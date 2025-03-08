import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { ConnectionStatus, JoinGameResponse, JoinGameService, RoomWatchStatus } from '@app/services/waiting-room/join-game.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { BehaviorSubject, Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-join-game-page',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './join-game-page.component.html',
    styleUrl: './join-game-page.component.scss',
})
export class JoinGamePageComponent implements OnInit, OnDestroy {
    readonly joinForm: FormGroup;
    readonly error$: Observable<string | null>;
    readonly isLoading$: BehaviorSubject<boolean>;
    readonly isConnectionActive$ = new BehaviorSubject<boolean>(true);
    readonly roomStatus$ = new BehaviorSubject<RoomWatchStatus | null>(null);

    private readonly joinGameService = inject(JoinGameService);
    private readonly gameSessionService = inject(GameSessionService);
    private readonly router = inject(Router);
    private readonly destroy$ = new Subject<void>();
    private watchedAccessCode: string | null = null;

    constructor() {
        this.joinForm = this.joinGameService.joinForm;
        this.error$ = this.joinGameService.error$;
        this.isLoading$ = new BehaviorSubject<boolean>(false);

        this.joinGameService.connectionStatus$.pipe(takeUntil(this.destroy$)).subscribe((status: ConnectionStatus) => {
            this.isConnectionActive$.next(status.isConnected);

            if (!status.isConnected) {
                this.joinForm.disable();
            } else {
                this.joinForm.enable();
            }
        });

        this.joinGameService.roomStatus$.pipe(takeUntil(this.destroy$)).subscribe((status) => {
            this.roomStatus$.next(status);
            if (status) {
                if (!status.isActive && this.watchedAccessCode) {
                    this.handleRoomEnded();
                } else if (status.isFull && this.watchedAccessCode) {
                    this.setLoading(false);
                }
            }
        });
    }

    ngOnInit(): void {
        // Always attempt to reconnect when the component initializes
        // This ensures we have a fresh connection status
        this.joinGameService.reconnect();
    }

    submitForm(): void {
        if (!this.validateForm() || !this.isConnectionActive$.value) return;
        const accessCode = this.getAccessCode();
        this.processJoinGame(accessCode);
    }

    clearErrors(): void {
        this.joinGameService.clearError();
    }

    tryReconnect(): void {
        this.joinGameService.reconnect();
    }

    ngOnDestroy(): void {
        if (this.watchedAccessCode) {
            this.joinGameService.stopWatching();
        }

        this.destroy$.next();
        this.destroy$.complete();
        this.isLoading$.complete();
        this.isConnectionActive$.complete();
        this.roomStatus$.complete();
    }

    private validateForm(): boolean {
        this.joinForm.markAllAsTouched();
        return this.joinForm.valid;
    }

    private getAccessCode(): string {
        return this.joinForm.get('accessCode')?.value ?? '';
    }

    private processJoinGame(accessCode: string): void {
        if (this.isLoading$.value) return;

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
            this.watchedAccessCode = response.accessCode;
            this.joinGameService.watchRoom(response.accessCode).pipe(takeUntil(this.destroy$)).subscribe();

            this.handleSuccessfulJoin(response.accessCode);
        } else {
            this.setLoading(false);
        }
    }

    private handleSuccessfulJoin(accessCode: string): void {
        this.gameSessionService.setAccessCode(accessCode);
        this.router.navigate([ROUTES.characterCreation]);
    }

    private handleRoomEnded(): void {
        this.setLoading(false);
        this.watchedAccessCode = null;
        this.router.navigate([ROUTES.home]);
    }

    private setLoading(isLoading: boolean): void {
        this.isLoading$.next(isLoading);
    }
}
