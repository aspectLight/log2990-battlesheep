import { inject, Injectable, OnDestroy } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';

import { GAME_ACCESS_CODE_CONFIG, SESSION_JOIN_ERROR_MESSAGES } from '@app/constants/game-session.constants';
import { CONNECTION_ERROR_MESSAGES, SERVER_ERROR_MESSAGES } from '@app/constants/network-errors.constants';
import { RoomEventType } from '@app/enums/session.enum';
import { JoinFormControl, ValidationErrorMessages } from '@app/enums/validation.enum';
import { JoinGameForm, JoinGameResponse, JoinGameState, VerifyAccessCodeResponse } from '@app/interfaces/session/form.interface';
import { ConnectionStatusService } from '@app/services/connection-status/connection-status.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { BehaviorSubject, catchError, map, Observable, of, Subject, switchMap, takeUntil } from 'rxjs';

export interface JoinRoomResponse {
    isJoined: boolean;
    hostId?: string;
    reason?: string;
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

    private readonly waitingRoomService = inject(WaitingRoomSocketService);
    private readonly connectionService = inject(ConnectionStatusService);
    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly state = new BehaviorSubject<JoinGameState>({ error: null });
    private readonly destroy$ = new Subject<void>();

    constructor() {
        this.error$ = this.state.pipe(
            takeUntil(this.destroy$),
            map((state) => state.error),
        );

        this.initializeFormValidation();
        this.initializeRoomEventsHandling();
    }

    get connectionStatus$() {
        return this.connectionService.connectionStatus$;
    }

    verifyAndJoinRoom(accessCode: string): Observable<boolean> {
        return this.verifyAccessCode(accessCode, true, true).pipe(map((response) => response.success && response.joinedRoom));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.state.complete();
    }

    clearErrorMessage(): void {
        this.state.next({ error: null });
    }

    resetForm(): void {
        this.joinForm.reset();
        this.clearErrorMessage();
    }

    reconnectToSocketServer(): void {
        this.connectionService.reconnectToSocketServer();
    }

    private initializeFormValidation(): void {
        this.joinForm
            .get(JoinFormControl.AccessCode)
            ?.valueChanges.pipe(takeUntil(this.destroy$))
            .subscribe(() => {
                const validationError = this.getAccessCodeValidationError();
                if (validationError) {
                    this.setErrorMessage(validationError);
                } else {
                    this.clearErrorMessage();
                }
            });
    }

    private initializeRoomEventsHandling(): void {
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

    private verifyAccessCode(accessCode: string, setParticipantRole: boolean, autoJoin: boolean): Observable<JoinGameResponse> {
        if (setParticipantRole) {
            this.userRoleService.setParticipant();
        }

        if (!this.validateAccessCodeFormat(accessCode)) {
            return of({ success: false, accessCode, joinedRoom: false });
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

    private getAccessCodeValidationError(): string | null {
        const control = this.joinForm.get(JoinFormControl.AccessCode);
        if (!control?.errors || !control.touched) return null;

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
            return this.handleValidVerification(result.accessCode, autoJoin);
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
        return of({ success: true, accessCode: verifiedCode, joinedRoom: false });
    }

    private attemptAutoJoin(verifiedCode: string): Observable<JoinGameResponse> {
        const socketId = this.connectionService.getSocketId();
        if (!socketId) {
            this.setErrorMessage(CONNECTION_ERROR_MESSAGES.connectionFailure);
            return of({ success: false, accessCode: verifiedCode, joinedRoom: false });
        }

        return this.waitingRoomService.joinRoom({ roomId: verifiedCode, accessCode: verifiedCode }).pipe(
            map((joinResponse) => this.handleJoinResponse(joinResponse, verifiedCode, socketId)),
            catchError((error) => this.handleJoinError(error, verifiedCode)),
        );
    }

    private handleJoinResponse(joinResponse: JoinRoomResponse, verifiedCode: string, socketId: string): JoinGameResponse {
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
        return of({ success: false, accessCode: sanitizedCode, joinedRoom: false });
    }

    private handleVerificationError(sanitizedCode: string): Observable<JoinGameResponse> {
        this.setErrorMessage(SESSION_JOIN_ERROR_MESSAGES.unexpected);
        return of({ success: false, accessCode: sanitizedCode, joinedRoom: false });
    }
}
