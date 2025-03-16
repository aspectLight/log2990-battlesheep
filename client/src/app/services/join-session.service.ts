import { inject, Injectable, OnDestroy } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';

import { GAME_ACCESS_CODE_CONFIG, SESSION_JOIN_ERROR_MESSAGES } from '@app/constants/game-session.constants';
import { CONNECTION_ERROR_MESSAGES, SERVER_ERROR_MESSAGES } from '@app/constants/network-errors.constants';
import { SOCKET_CONNECTION_TIMEOUTS } from '@app/constants/network-socket.constants';

import { ConnectionState, RoomEventType } from '@app/enums/connection.enum';
import { JoinFormControl, ValidationErrorMessages } from '@app/enums/validation.enum';
import { ConnectionStatus, JoinGameForm, JoinGameResponse, JoinGameState, VerifyAccessCodeResponse } from '@app/interfaces/session.interface';
import { LobbyFacadeService } from '@app/services/lobby/lobby-facade.service';
import { RoomFailureReason } from '@common/dto/room-event.dto';
import { BehaviorSubject, catchError, map, merge, Observable, of, Subject, switchMap, takeUntil } from 'rxjs';
import { UserRoleService } from './user-role.service';
import { SocketClientService } from './websockets/socket-client.service';
import { WaitingRoomSocketService } from './websockets/waiting-room-socket.service';

interface ExtendedJoinGameState extends JoinGameState {
    errorReason?: RoomFailureReason;
}

@Injectable({
    providedIn: 'root',
})
export class JoinSessionService implements OnDestroy {
    readonly joinForm = new FormGroup<JoinGameForm>({
        [JoinFormControl.AccessCode]: new FormControl('', {
            validators: [
                Validators.required,
                Validators.maxLength(GAME_ACCESS_CODE_CONFIG.length),
                Validators.pattern(GAME_ACCESS_CODE_CONFIG.pattern),
            ],
            updateOn: JoinFormControl.UpdateOn,
            nonNullable: true,
        }),
    });

    readonly error$: Observable<string | null>;

    readonly connectionStatus$ = new BehaviorSubject<ConnectionStatus>({
        state: ConnectionState.Connecting,
    });

    private readonly waitingRoomService = inject(WaitingRoomSocketService);
    private readonly socketClient = inject(SocketClientService);
    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly state = new BehaviorSubject<ExtendedJoinGameState>({ error: null });
    private readonly destroy$ = new Subject<void>();
    private socketConnectionTimeout: number | null = null;

    constructor() {
        this.error$ = merge(
            this.joinForm.get(JoinFormControl.AccessCode)?.valueChanges.pipe(
                takeUntil(this.destroy$),
                map(() => this.getAccessCodeValidationError()),
            ) || of(null),
            this.state.pipe(
                takeUntil(this.destroy$),
                map((state) => state.error),
            ),
        );

        this.lobbyFacade.roomEvents$.pipe(takeUntil(this.destroy$)).subscribe((event) => {
            if (event.type === RoomEventType.Error) {
                const errorCode = this.lobbyFacade.errorCode();
                const errorMessage = errorCode ? errorCode.toString() : SESSION_JOIN_ERROR_MESSAGES.defaultFailure;
                let failureReason: RoomFailureReason | undefined;

                if (errorCode) {
                    const errorStr = errorCode.toString();
                    const matchingReason = Object.values(RoomFailureReason).find((reason) => reason === errorStr);
                    if (matchingReason) {
                        failureReason = matchingReason as RoomFailureReason;
                    }
                }

                this.setErrorMessage(errorMessage, failureReason);
                if (errorCode) {
                    this.lobbyFacade.clearErrorCode();
                }
            }
        });
    }

    verifyAccessCode(accessCode: string, setParticipantRole: boolean, autoJoin: boolean): Observable<JoinGameResponse> {
        console.log('verifyAccessCode', accessCode, setParticipantRole, autoJoin);
        if (setParticipantRole) {
            this.userRoleService.setParticipant();
        }

        if (!this.validateAccessCodeFormat(accessCode)) {
            return of({ success: false, accessCode });
        }

        const sanitizedCode = this.sanitizeAccessCode(accessCode);

        return this.waitingRoomService.joinRoom({ roomId: sanitizedCode, accessCode: sanitizedCode }).pipe(
            map((response) => {
                const result: VerifyAccessCodeResponse = {
                    isValid: !!response.isJoined,
                    accessCode: sanitizedCode,
                    reason: response.reason,
                };
                return result;
            }),
            switchMap((result) => this.handleVerificationResult(result, sanitizedCode, autoJoin)),
            catchError(() => this.handleVerificationError(sanitizedCode)),
        );
    }

    verifyAndJoinRoom(accessCode: string): Observable<boolean> {
        console.log('verifyAndJoinRoom', accessCode);
        return this.verifyAccessCode(accessCode, true, true).pipe(map((response) => response.success && response.joinedRoom === true));
    }

    joinRoom(roomId: string): Observable<boolean> {
        console.log('joinRoom', roomId);
        const socketId = this.socketClient.getSocketId();
        if (!socketId) {
            this.setErrorMessage(CONNECTION_ERROR_MESSAGES.connectionFailure);
            return of(false);
        }

        return this.lobbyFacade.joinRoom(roomId).pipe(
            map(() => true),
            catchError((error) => {
                const errorMessage = error instanceof Error ? error.message : SESSION_JOIN_ERROR_MESSAGES.unexpected;
                this.setErrorMessage(errorMessage);
                return of(false);
            }),
        );
    }

    currentErrorReason(): RoomFailureReason | undefined {
        return this.state.value.errorReason;
    }

    ngOnDestroy(): void {
        this.clearSocketConnectionTimeout();
        this.destroy$.next();
        this.destroy$.complete();
        this.state.complete();
        this.connectionStatus$.complete();
    }

    clearErrorMessage(): void {
        this.state.next({ error: null, errorReason: undefined });
    }

    reconnectToSocketServer(): void {
        this.connectionStatus$.next({ state: ConnectionState.Connecting });
        this.initializeSocketConnection();
    }

    private initializeSocketConnection(): void {
        this.clearSocketConnectionTimeout();

        try {
            if (this.socketClient.isSocketAlive()) {
                this.connectionStatus$.next({ state: ConnectionState.Connected });
                return;
            }

            this.connectionStatus$.next({ state: ConnectionState.Connecting });
            this.socketClient.connect();

            this.socketConnectionTimeout = window.setTimeout(() => this.checkSocketConnectionStatus(), SOCKET_CONNECTION_TIMEOUTS.connectionAttempt);
        } catch (error) {
            this.handleSocketConnectionFailure();
        }
    }

    private checkSocketConnectionStatus(): void {
        if (this.socketClient.isSocketAlive()) {
            this.connectionStatus$.next({ state: ConnectionState.Connected });
        } else {
            this.handleSocketConnectionFailure();
        }
    }

    private clearSocketConnectionTimeout(): void {
        if (this.socketConnectionTimeout !== null) {
            window.clearTimeout(this.socketConnectionTimeout);
            this.socketConnectionTimeout = null;
        }
    }

    private handleSocketConnectionFailure(): void {
        const errorMessage = CONNECTION_ERROR_MESSAGES.connectionFailure;
        this.setErrorMessage(errorMessage);
        this.connectionStatus$.next({
            state: ConnectionState.Disconnected,
            errorMessage,
        });
    }

    private getAccessCodeValidationError(): string | null {
        const control = this.joinForm.get(JoinFormControl.AccessCode);
        if (!control?.errors) return null;

        const errorType = Object.keys(control.errors)[0] as keyof typeof ValidationErrorMessages;
        return ValidationErrorMessages[errorType] || null;
    }

    private validateAccessCodeFormat(accessCode: string): boolean {
        if (!GAME_ACCESS_CODE_CONFIG.pattern.test(accessCode)) {
            this.setErrorMessage(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
            return false;
        }
        return true;
    }

    private sanitizeAccessCode(accessCode: string): string {
        return accessCode.trim();
    }

    private setErrorMessage(error: string, reason?: RoomFailureReason): void {
        this.state.next({ error, errorReason: reason });
    }

    private initializeRoomState(roomId: string, playerId: string, hostId: string): void {
        this.lobbyFacade.updateRoomState(roomId, playerId, hostId);
        this.lobbyFacade.setConnectionStatus(true);
    }

    private handleVerificationResult(result: VerifyAccessCodeResponse, sanitizedCode: string, autoJoin: boolean): Observable<JoinGameResponse> {
        if (result.isValid) {
            return this.handleValidVerification(result.accessCode ?? sanitizedCode, autoJoin);
        }
        return this.handleInvalidVerification(result.reason, sanitizedCode);
    }

    private handleValidVerification(verifiedCode: string, autoJoin: boolean): Observable<JoinGameResponse> {
        if (this.userRoleService.isParticipant()) {
            this.lobbyFacade.updateRoomState(verifiedCode, '', '');

            if (autoJoin) {
                return this.attemptAutoJoin(verifiedCode);
            }
        }
        return of({ success: true, accessCode: verifiedCode });
    }

    private attemptAutoJoin(verifiedCode: string): Observable<JoinGameResponse> {
        const socketId = this.socketClient.getSocketId();
        if (!socketId) {
            this.setErrorMessage(CONNECTION_ERROR_MESSAGES.connectionFailure);
            return of({ success: false, accessCode: verifiedCode });
        }

        return this.waitingRoomService.joinRoom({ roomId: verifiedCode, accessCode: verifiedCode }).pipe(
            map((joinResponse) => this.handleJoinResponse(joinResponse, verifiedCode, socketId)),
            catchError((error) => this.handleJoinError(error, verifiedCode)),
        );
    }

    private handleJoinResponse(
        joinResponse: { isJoined: boolean; hostId?: string; reason?: string },
        verifiedCode: string,
        socketId: string,
    ): JoinGameResponse {
        if (joinResponse.isJoined) {
            this.initializeRoomState(verifiedCode, socketId, joinResponse.hostId ?? '');
            return { success: true, accessCode: verifiedCode, joinedRoom: true };
        }

        if (joinResponse.reason) {
            const errorKey = joinResponse.reason as RoomFailureReason;
            const errorMessage = (SERVER_ERROR_MESSAGES as Record<string, string>)[errorKey] || SESSION_JOIN_ERROR_MESSAGES.defaultFailure;
            this.setErrorMessage(errorMessage, errorKey);
        } else {
            this.setErrorMessage(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
        }
        return { success: true, accessCode: verifiedCode, joinedRoom: false };
    }

    private handleJoinError(error: unknown, verifiedCode: string): Observable<JoinGameResponse> {
        const errorMessage = error instanceof Error ? error.message : SESSION_JOIN_ERROR_MESSAGES.unexpected;
        this.setErrorMessage(errorMessage);
        return of({ success: true, accessCode: verifiedCode, joinedRoom: false });
    }

    private handleInvalidVerification(reason: string | undefined, sanitizedCode: string): Observable<JoinGameResponse> {
        if (reason) {
            const errorKey = reason as RoomFailureReason;
            const errorMessage = (SERVER_ERROR_MESSAGES as Record<string, string>)[errorKey] || SESSION_JOIN_ERROR_MESSAGES.defaultFailure;
            this.setErrorMessage(errorMessage, errorKey);
        } else {
            this.setErrorMessage(SESSION_JOIN_ERROR_MESSAGES.defaultFailure);
        }
        return of({ success: false, accessCode: sanitizedCode });
    }

    private handleVerificationError(sanitizedCode: string): Observable<JoinGameResponse> {
        this.setErrorMessage(SESSION_JOIN_ERROR_MESSAGES.unexpected);
        return of({ success: false, accessCode: sanitizedCode });
    }
}
