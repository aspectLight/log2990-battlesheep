import { Injectable, inject } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { WaitingRoomGateway } from '@app/services/gateway/waiting-room.gateway';
import { JOIN_SESSION_ERRORS } from '@app/shared/constants/error-messages.constants';
import { JoinRoomFailureReason } from '@common/dto/events/waiting-room-events';
import { BehaviorSubject, Observable, catchError, map, merge, of } from 'rxjs';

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

const JOIN_FAILURE_ERROR_MESSAGES: Record<JoinRoomFailureReason, string> = {
    [JoinRoomFailureReason.RoomNotFound]: "La session avec ce code n'existe pas. Vérifiez le code et réessayez.",
    [JoinRoomFailureReason.RoomFull]: 'La session est pleine. Veuillez rejoindre une autre session.',
} as const;

@Injectable({
    providedIn: 'root',
})
export class JoinGameService {
    readonly joinForm = new FormGroup<JoinGameForm>({
        [FORM_CONTROL.accessCode]: new FormControl('', {
            validators: [Validators.required, Validators.maxLength(ACCESS_CODE.length), Validators.pattern(ACCESS_CODE.pattern)],
            updateOn: FORM_CONTROL.updateOn,
            nonNullable: true,
        }),
    });

    readonly error$: Observable<string | null>;

    private readonly waitingRoomGateway = inject(WaitingRoomGateway);
    private readonly state = new BehaviorSubject<JoinGameState>({ error: null });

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
    }

    joinGame(accessCode: string): Observable<JoinGameResponse> {
        if (!this.validateAccessCode(accessCode)) {
            return of({ success: false, accessCode });
        }

        const sanitizedCode = this.sanitizeAccessCode(accessCode);

        return this.waitingRoomGateway.verifyAccessCode(sanitizedCode).pipe(
            map((result) => {
                if (result.isValid) {
                    return { success: true, accessCode: sanitizedCode };
                } else {
                    this.setError(JOIN_SESSION_ERRORS.defaultFailure);
                    return { success: false, accessCode: sanitizedCode };
                }
            }),
            catchError((error: { reason?: JoinRoomFailureReason }) => {
                if (error?.reason && Object.values(JoinRoomFailureReason).includes(error.reason)) {
                    this.setError(JOIN_FAILURE_ERROR_MESSAGES[error.reason]);
                } else {
                    this.setError(JOIN_SESSION_ERRORS.unexpected);
                }
                return of({ success: false, accessCode: sanitizedCode });
            }),
        );
    }

    clearError(): void {
        this.state.next({ error: null });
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
}
