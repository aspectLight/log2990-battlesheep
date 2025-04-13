import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { ConnectionState } from '@app/enums/session.enum';
import { JoinFormControl } from '@app/enums/validation.enum';
import { ConnectionStatus, ConnectionUIState } from '@app/interfaces/session/connection.interface';
import { ConnectionStatusService } from '@app/services/connection-status/connection-status.service';
import { JoinSessionService } from '@app/services/join-session/join-session.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';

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

    readonly isLoading = computed(() => this.loading());

    readonly isConnected = computed(() => this.connection().isConnected);
    readonly isConnecting = computed(() => this.connection().isConnecting);

    private readonly connection = signal<ConnectionUIState>({
        isConnected: false,
        isConnecting: true,
    });
    private readonly loading = signal<boolean>(false);

    private readonly joinGameService = inject(JoinSessionService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly connectionService = inject(ConnectionStatusService);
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

        const accessCode = this.joinForm.get(JoinFormControl.AccessCode)?.value ?? '';
        this.processJoinGame(accessCode);
    }

    clearErrors(): void {
        this.joinGameService.clearErrorMessage();
    }

    tryReconnect(): void {
        this.joinGameService.reconnectToSocketServer();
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
                this.joinForm.enable();
            } else {
                this.joinForm.disable();
            }
        });
    }

    private setupConnectionStatusSubscription(): void {
        this.connectionService
            .getConnectionStatus()
            .pipe(takeUntil(this.destroy$))
            .subscribe((status: ConnectionStatus) => {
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

    private cleanupSubscriptions(): void {
        this.destroy$.next();
        this.destroy$.complete();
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
        this.loading.update(() => isLoading);
    }
}
