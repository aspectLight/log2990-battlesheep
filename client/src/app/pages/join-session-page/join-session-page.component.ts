import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { ConnectionState } from '@app/enums/connection.enum';
import { JoinFormControl } from '@app/enums/validation.enum';
import { ConnectionStatus, ConnectionUIState, LoadingState } from '@app/interfaces/session.interface';
import { JoinSessionService } from '@app/services/join-session.service';
import { UserRoleService } from '@app/services/user-role.service';
import { RoomFailureReason } from '@common/dtos/room-event.dto';

import { Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-join-session-page',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './join-session-page.component.html',
    styleUrl: './join-session-page.component.scss',
})
export class JoinSessionPageComponent implements OnInit, OnDestroy {
    readonly joinForm: FormGroup;
    readonly error$: Observable<string | null>;

    readonly loading = signal<LoadingState>({ isLoading: false });
    readonly isLoading = computed(() => this.loading().isLoading);

    readonly connection = signal<ConnectionUIState>({
        isConnected: false,
        isConnecting: true,
    });
    readonly isConnected = computed(() => this.connection().isConnected);
    readonly isConnecting = computed(() => this.connection().isConnecting);

    readonly accessCodeInvalid = computed(() => {
        const control = this.joinForm.get(JoinFormControl.AccessCode);
        return control?.touched && control?.invalid;
    });

    private readonly joinGameService = inject(JoinSessionService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly router = inject(Router);
    private readonly destroy$ = new Subject<void>();

    constructor() {
        this.joinForm = this.joinGameService.joinForm;
        this.error$ = this.joinGameService.error$;

        this.setupConnectionStatusSubscription();
        this.setupFormConnectionEffect();
    }

    ngOnInit(): void {
        this.joinGameService.reconnectToSocketServer();
        this.userRoleService.setParticipant();
        this.joinGameService.resetForm();
    }

    submitForm(): void {
        if (!this.canSubmitForm()) {
            return;
        }

        const accessCode = this.getAccessCode();
        this.processJoinGame(accessCode);
    }

    clearErrors(): void {
        this.joinGameService.clearErrorMessage();
    }

    tryReconnect(): void {
        this.joinGameService.reconnectToSocketServer();
    }

    isRoomFull(): boolean {
        return this.joinGameService.currentErrorReason() === RoomFailureReason.RoomFull;
    }

    isRoomLocked(): boolean {
        return this.joinGameService.currentErrorReason() === RoomFailureReason.RoomLocked;
    }

    onReturn(): void {
        this.joinGameService.resetForm();
        this.router.navigate([ROUTES.home]);
    }

    ngOnDestroy(): void {
        this.joinGameService.resetForm();
        this.cleanupSubscriptions();
    }

    private canSubmitForm(): boolean {
        if (!this.isConnected()) {
            return false;
        }

        this.joinForm.markAllAsTouched();
        return this.joinForm.valid;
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
            this.updateConnectionState(status.state);
        });
    }

    private updateConnectionState(state: ConnectionState): void {
        switch (state) {
            case ConnectionState.Connected:
                this.connection.update(() => ({
                    isConnected: true,
                    isConnecting: false,
                }));
                break;
            case ConnectionState.Connecting:
                this.connection.update(() => ({
                    isConnected: false,
                    isConnecting: true,
                }));
                break;
            case ConnectionState.Disconnected:
                this.connection.update(() => ({
                    isConnected: false,
                    isConnecting: false,
                }));
                break;
        }
    }

    private disableForm(): void {
        this.joinForm.disable();
    }

    private enableForm(): void {
        this.joinForm.enable();
    }

    private cleanupSubscriptions(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private getAccessCode(): string {
        return this.joinForm.get(JoinFormControl.AccessCode)?.value ?? '';
    }

    private processJoinGame(accessCode: string): void {
        if (this.isLoading()) {
            return;
        }

        this.setLoading(true);
        this.joinGameService
            .verifyAndJoinRoom(accessCode)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (success: boolean) => this.handleJoinRoomResponse(success),
                error: () => this.setLoading(false),
                complete: () => this.setLoading(false),
            });
    }

    private handleJoinRoomResponse(success: boolean): void {
        if (success) {
            this.router.navigate([ROUTES.characterCreation]);
        }
        this.setLoading(false);
    }

    private setLoading(isLoading: boolean): void {
        this.loading.update(() => ({ isLoading }));
    }
}
