import { inject, Injectable, OnDestroy } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import { WaitingRoomGateway } from '@app/services/gateway/waiting-room.gateway';
import { JOIN_SESSION_ERRORS } from '@app/shared/constants/error-messages.constants';
import { RoomEndReason, RoomFailureReason } from '@common/dto/events';
import { BehaviorSubject, catchError, map, merge, Observable, of, shareReplay, Subject, takeUntil } from 'rxjs';

interface AccessCodeConfig {
    readonly length: number;
    readonly pattern: RegExp;
}

interface JoinGameForm {
    [key: string]: FormControl<string>;
}

export interface JoinGameResponse {
    success: boolean;
    accessCode: string;
}

interface JoinGameState {
    error: string | null;
}

const ACCESS_CODE: AccessCodeConfig = {
    length: 4,
    pattern: /^\d{4}$/,
} as const;

export const FORM_CONTROL = {
    accessCode: 'accessCode',
    updateOn: 'change',
} as const;

const VALIDATION_ERROR = {
    maxLength: 'maxlength',
    pattern: 'pattern',
} as const;

const JOIN_GAME_MESSAGES: Record<(typeof VALIDATION_ERROR)[keyof typeof VALIDATION_ERROR], string> = {
    [VALIDATION_ERROR.maxLength]: "Le code d'accès doit comporter 4 chiffres",
    [VALIDATION_ERROR.pattern]: "Le code d'accès doit contenir uniquement des chiffres",
} as const;

const JOIN_FAILURE_ERROR_MESSAGES: Record<RoomFailureReason, string> = {
    [RoomFailureReason.RoomNotFound]: "La session avec ce code n'existe pas. Vérifiez le code et réessayez.",
    [RoomFailureReason.RoomFull]: 'La session est pleine. Veuillez rejoindre une autre session.',
} as const;

export interface ConnectionStatus {
    isConnected: boolean;
    errorMessage?: string;
}

export interface RoomWatchStatus {
    isActive: boolean;
    isFull: boolean;
    reason?: RoomEndReason;
}

const ROOM_STATUS_ERRORS = {
    roomFull: 'The session is full. Please try another session.',
    roomEnded: 'This session has been ended by the host.',
    roomDisabled: 'This session is no longer available.',
};

const SOCKET_CONNECTION_TIMEOUT_MS = 300;

@Injectable({
    providedIn: 'root',
})
export class JoinGameService implements OnDestroy {
    readonly joinForm = new FormGroup<JoinGameForm>({
        [FORM_CONTROL.accessCode]: new FormControl('', {
            validators: [Validators.required, Validators.maxLength(ACCESS_CODE.length), Validators.pattern(ACCESS_CODE.pattern)],
            updateOn: FORM_CONTROL.updateOn,
            nonNullable: true,
        }),
    });

    readonly error$: Observable<string | null>;
    readonly connectionStatus$ = new BehaviorSubject<ConnectionStatus>({ isConnected: true });
    readonly roomStatus$ = new BehaviorSubject<RoomWatchStatus | null>(null);

    private readonly waitingRoomGateway = inject(WaitingRoomGateway);
    private readonly socketClient = inject(SocketClientService);
    private readonly state = new BehaviorSubject<JoinGameState>({ error: null });
    private readonly destroy$ = new Subject<void>();
    private monitoringRoomId: string | null = null;

    constructor() {
        this.error$ = merge(
            this.joinForm.get(FORM_CONTROL.accessCode)?.valueChanges.pipe(
                map(() => {
                    const control = this.joinForm.get(FORM_CONTROL.accessCode);
                    if (!control?.errors) return null;
                    const errorType = Object.keys(control.errors)[0] as keyof typeof JOIN_GAME_MESSAGES;
                    return JOIN_GAME_MESSAGES[errorType] || null;
                }),
            ) || of(null),
            this.state.pipe(map((state) => state.error)),
        );
        this.initializeSocketConnection();
        this.setupRoomStatusListener();
    }

    joinGame(accessCode: string): Observable<JoinGameResponse> {
        if (!this.validateAccessCode(accessCode)) {
            return of({ success: false, accessCode });
        }

        const sanitizedCode = this.sanitizeAccessCode(accessCode);

        return this.waitingRoomGateway.verifyAccessCode(sanitizedCode).pipe(
            map((result) => {
                if (result.isValid) {
                    const verifiedCode = result.accessCode || sanitizedCode;
                    return { success: true, accessCode: verifiedCode };
                } else {
                    if (result.reason) {
                        this.setError(JOIN_FAILURE_ERROR_MESSAGES[result.reason]);
                    } else {
                        this.setError(JOIN_SESSION_ERRORS.defaultFailure);
                    }
                    return { success: false, accessCode: sanitizedCode };
                }
            }),
            catchError((error: { reason?: RoomFailureReason }) => {
                if (error?.reason && Object.values(RoomFailureReason).includes(error.reason)) {
                    this.setError(JOIN_FAILURE_ERROR_MESSAGES[error.reason]);
                } else {
                    this.setError(JOIN_SESSION_ERRORS.unexpected);
                }
                return of({ success: false, accessCode: sanitizedCode });
            }),
        );
    }

    watchRoom(accessCode: string): Observable<RoomWatchStatus | null> {
        if (this.monitoringRoomId === accessCode) {
            return this.roomStatus$.asObservable();
        }

        this.stopWatching();
        this.monitoringRoomId = accessCode;

        return this.waitingRoomGateway.watchRoom(accessCode).pipe(
            map((status) => {
                const watchStatus: RoomWatchStatus = {
                    isActive: status.isActive,
                    isFull: status.isFull,
                    reason: status.reason,
                };
                this.roomStatus$.next(watchStatus);

                if (!status.isActive) {
                    if (status.reason === RoomEndReason.AdminLeft) {
                        this.setError(ROOM_STATUS_ERRORS.roomEnded);
                    } else {
                        this.setError(ROOM_STATUS_ERRORS.roomDisabled);
                    }
                } else if (status.isFull) {
                    this.setError(ROOM_STATUS_ERRORS.roomFull);
                }

                return watchStatus;
            }),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    stopWatching(): void {
        this.monitoringRoomId = null;
        this.roomStatus$.next(null);
    }

    ngOnDestroy(): void {
        this.stopWatching();
        this.destroy$.next();
        this.destroy$.complete();
        this.state.complete();
        this.connectionStatus$.complete();
        this.roomStatus$.complete();
    }

    clearError(): void {
        this.state.next({ error: null });
    }

    reconnect(): void {
        this.initializeSocketConnection();
    }

    resetJoiningState(): void {
        this.clearError();
    }

    private initializeSocketConnection(): void {
        if (!this.socketClient.isSocketAlive()) {
            try {
                this.socketClient.connect();
                setTimeout(() => {
                    if (this.socketClient.isSocketAlive()) {
                        this.connectionStatus$.next({ isConnected: true });
                    } else {
                        this.handleConnectionFailure();
                    }
                }, SOCKET_CONNECTION_TIMEOUT_MS);
            } catch (error) {
                this.handleConnectionFailure();
            }
        } else {
            this.connectionStatus$.next({ isConnected: true });
        }
    }

    private handleConnectionFailure(): void {
        const errorMessage = 'Impossible de se connecter au serveur.';
        this.setError(errorMessage);
        this.connectionStatus$.next({
            isConnected: false,
            errorMessage,
        });
    }

    private validateAccessCode(accessCode: string): boolean {
        if (!ACCESS_CODE.pattern.test(accessCode)) {
            this.setError(JOIN_SESSION_ERRORS.defaultFailure);
            return false;
        }
        return true;
    }

    private sanitizeAccessCode(accessCode: string): string {
        return accessCode.trim();
    }

    private setError(error: string): void {
        this.state.next({ error });
    }

    private setupRoomStatusListener(): void {
        this.waitingRoomGateway.roomStatusUpdated$.pipe(takeUntil(this.destroy$)).subscribe((status) => {
            if (!this.monitoringRoomId) return;

            const watchStatus: RoomWatchStatus = {
                isActive: status.isActive,
                isFull: status.isFull,
                reason: status.reason,
            };

            this.roomStatus$.next(watchStatus);

            if (!status.isActive) {
                if (status.reason === RoomEndReason.AdminLeft) {
                    this.setError(ROOM_STATUS_ERRORS.roomEnded);
                } else {
                    this.setError(ROOM_STATUS_ERRORS.roomDisabled);
                }
            } else if (status.isFull) {
                this.setError(ROOM_STATUS_ERRORS.roomFull);
            }
        });
    }
}
