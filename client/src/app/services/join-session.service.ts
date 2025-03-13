import { inject, Injectable, OnDestroy } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ACCESS_CODE_CONFIG } from '@app/constants/access-code.constants';
import { JOIN_SESSION_ERRORS } from '@app/constants/error-messages-2.constants';
import { CONNECTION_ERROR_MESSAGES, SERVER_ERROR_MESSAGES } from '@app/constants/server-error-messages.constants';
import { SOCKET_CONNECTION_TIMEOUTS } from '@app/constants/socket-connection-timeouts.constants';
import { ConnectionState } from '@app/enums/connection-state.enum';
import { ValidationErrorMessages } from '@app/enums/error-messages.enum';
import { JoinFormControl } from '@app/enums/join-form-control.enum';
import { ConnectionStatus } from '@app/interfaces/connection-status.interface';
import { JoinGameForm, JoinGameResponse, JoinGameState } from '@app/interfaces/join-session.interfaces';
import { RoomFailureReason } from '@common/dto/session/waiting-room.event-type';
import { BehaviorSubject, catchError, map, merge, Observable, of, Subject, switchMap, takeUntil } from 'rxjs';
import { UserRoleService } from './user-role.service';
import { WaitingRoomStateManagerService } from './waiting-room-state-manager.service';
import { SocketClientService } from './websockets/socket-client.service';
import { WaitingRoomSocketService } from './websockets/waiting-room-socket.service';

/**
 * Service for managing game join functionality
 * Handles form validation, access code verification, and socket connection management
 */
@Injectable({
    providedIn: 'root',
})
export class JoinSessionService implements OnDestroy {
    /**
     * Form for access code input with validation
     */
    readonly joinForm = new FormGroup<JoinGameForm>({
        [JoinFormControl.AccessCode]: new FormControl('', {
            validators: [Validators.required, Validators.maxLength(ACCESS_CODE_CONFIG.length), Validators.pattern(ACCESS_CODE_CONFIG.pattern)],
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
    private readonly waitingRoomState = inject(WaitingRoomStateManagerService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly state = new BehaviorSubject<JoinGameState>({ error: null });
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
    }

    /**
     * Verifies access code and returns success/failure response
     * @param accessCode The access code to verify
     * @param setParticipantRole Whether to set participant role before verification
     * @param autoJoin Whether to automatically join the room if verification is successful
     * @returns Observable of join game response
     */
    verifyAccessCode(accessCode: string, setParticipantRole: boolean, autoJoin: boolean): Observable<JoinGameResponse> {
        if (setParticipantRole) {
            this.userRoleService.setParticipant();
        }

        if (!this.validateAccessCodeFormat(accessCode)) {
            return of({ success: false, accessCode });
        }

        const sanitizedCode = this.sanitizeAccessCode(accessCode);
        return this.waitingRoomService.verifyAccessCode(sanitizedCode).pipe(
            switchMap((result) => this.handleVerificationResult(result, sanitizedCode, autoJoin)),
            catchError(() => this.handleVerificationError(sanitizedCode)),
        );
    }

    /**
     * Verifies access code and joins the room if verification is successful
     * @param accessCode The access code to verify and use for joining
     * @returns Observable that emits true if joined successfully, false otherwise
     */
    verifyAndJoinRoom(accessCode: string): Observable<boolean> {
        return this.verifyAccessCode(accessCode, true, true).pipe(map((response) => response.success && response.joinedRoom === true));
    }

    /**
     * Joins a room with the verified access code
     * @param roomId The verified room ID/access code
     * @returns Observable that emits true if join was successful, false otherwise
     */
    joinRoom(roomId: string): Observable<boolean> {
        const socketId = this.socketClient.getSocketId();
        if (!socketId) {
            this.setErrorMessage(CONNECTION_ERROR_MESSAGES.connectionFailure);
            return of(false);
        }

        return this.waitingRoomState.joinRoom(roomId).pipe(
            map((response) => {
                if (response.isJoined) {
                    this.initializeRoomState(roomId, socketId, response.hostId);
                    return true;
                } else {
                    if (response.reason) {
                        const errorMessage = SERVER_ERROR_MESSAGES[response.reason as RoomFailureReason] || JOIN_SESSION_ERRORS.defaultFailure;
                        this.setErrorMessage(errorMessage);
                    } else {
                        this.setErrorMessage(JOIN_SESSION_ERRORS.defaultFailure);
                    }
                    return false;
                }
            }),
            catchError((error) => {
                const errorMessage = error instanceof Error ? error.message : JOIN_SESSION_ERRORS.unexpected;
                this.setErrorMessage(errorMessage);
                return of(false);
            }),
        );
    }

    /**
     * Clean up resources on component destroy
     */
    ngOnDestroy(): void {
        this.clearSocketConnectionTimeout();
        this.destroy$.next();
        this.destroy$.complete();
        this.state.complete();
        this.connectionStatus$.complete();
    }

    /**
     * Clear the current error message
     */
    clearErrorMessage(): void {
        this.state.next({ error: null });
    }

    /**
     * Attempt to reconnect to the socket server
     */
    reconnectToSocketServer(): void {
        this.connectionStatus$.next({ state: ConnectionState.Connecting });
        this.initializeSocketConnection();
    }

    /**
     * Initialize socket connection with timeout
     */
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

    /**
     * Check if socket connection was successful after timeout
     */
    private checkSocketConnectionStatus(): void {
        if (this.socketClient.isSocketAlive()) {
            this.connectionStatus$.next({ state: ConnectionState.Connected });
        } else {
            this.handleSocketConnectionFailure();
        }
    }

    /**
     * Clear socket connection timeout if set
     */
    private clearSocketConnectionTimeout(): void {
        if (this.socketConnectionTimeout !== null) {
            window.clearTimeout(this.socketConnectionTimeout);
            this.socketConnectionTimeout = null;
        }
    }

    /**
     * Handle socket connection failure by setting error state
     */
    private handleSocketConnectionFailure(): void {
        const errorMessage = CONNECTION_ERROR_MESSAGES.connectionFailure;
        this.setErrorMessage(errorMessage);
        this.connectionStatus$.next({
            state: ConnectionState.Disconnected,
            errorMessage,
        });
    }

    /**
     * Get validation error from form control if present
     * @returns Error message or null if no errors
     */
    private getAccessCodeValidationError(): string | null {
        const control = this.joinForm.get(JoinFormControl.AccessCode);
        if (!control?.errors) return null;

        const errorType = Object.keys(control.errors)[0] as keyof typeof ValidationErrorMessages;
        return ValidationErrorMessages[errorType] || null;
    }

    /**
     * Validate access code format
     * @param accessCode Access code to validate
     * @returns True if valid, false if invalid
     */
    private validateAccessCodeFormat(accessCode: string): boolean {
        if (!ACCESS_CODE_CONFIG.pattern.test(accessCode)) {
            this.setErrorMessage(JOIN_SESSION_ERRORS.defaultFailure);
            return false;
        }
        return true;
    }

    /**
     * Sanitize access code by trimming whitespace
     * @param accessCode Access code to sanitize
     * @returns Sanitized access code
     */
    private sanitizeAccessCode(accessCode: string): string {
        return accessCode.trim();
    }

    /**
     * Set error message in state
     * @param error Error message to set
     */
    private setErrorMessage(error: string): void {
        this.state.next({ error });
    }

    /**
     * Initializes the room state with joined information
     * @param roomId The room ID
     * @param playerId The player ID
     * @param hostId The host ID
     */
    private initializeRoomState(roomId: string, playerId: string, hostId: string): void {
        this.waitingRoomState.updateRoomState(roomId, playerId, hostId);
        this.waitingRoomState.setConnectionStatus(true);
    }

    private handleVerificationResult(
        result: { isValid: boolean; accessCode?: string; reason?: string },
        sanitizedCode: string,
        autoJoin: boolean,
    ): Observable<JoinGameResponse> {
        if (result.isValid) {
            return this.handleValidVerification(result.accessCode ?? sanitizedCode, autoJoin);
        }
        return this.handleInvalidVerification(result.reason, sanitizedCode);
    }

    private handleValidVerification(verifiedCode: string, autoJoin: boolean): Observable<JoinGameResponse> {
        if (this.userRoleService.isParticipant()) {
            this.waitingRoomState.updateRoomState(verifiedCode, '', '');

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

        return this.waitingRoomService.joinRoom({ roomId: verifiedCode, playerId: socketId }).pipe(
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
            const errorMessage = SERVER_ERROR_MESSAGES[joinResponse.reason as RoomFailureReason] || JOIN_SESSION_ERRORS.defaultFailure;
            this.setErrorMessage(errorMessage);
        } else {
            this.setErrorMessage(JOIN_SESSION_ERRORS.defaultFailure);
        }
        return { success: true, accessCode: verifiedCode, joinedRoom: false };
    }

    private handleJoinError(error: unknown, verifiedCode: string): Observable<JoinGameResponse> {
        const errorMessage = error instanceof Error ? error.message : JOIN_SESSION_ERRORS.unexpected;
        this.setErrorMessage(errorMessage);
        return of({ success: true, accessCode: verifiedCode, joinedRoom: false });
    }

    private handleInvalidVerification(reason: string | undefined, sanitizedCode: string): Observable<JoinGameResponse> {
        if (reason) {
            const errorMessage = SERVER_ERROR_MESSAGES[reason] || JOIN_SESSION_ERRORS.defaultFailure;
            this.setErrorMessage(errorMessage);
        } else {
            this.setErrorMessage(JOIN_SESSION_ERRORS.defaultFailure);
        }
        return of({ success: false, accessCode: sanitizedCode });
    }

    private handleVerificationError(sanitizedCode: string): Observable<JoinGameResponse> {
        this.setErrorMessage(JOIN_SESSION_ERRORS.unexpected);
        return of({ success: false, accessCode: sanitizedCode });
    }
}
