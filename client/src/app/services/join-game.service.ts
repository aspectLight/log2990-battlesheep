import { Injectable, inject } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { JOIN_SESSION_ERRORS } from '@app/constants/error-messages.constants';
import { SocketService } from '@app/services/socket.service';
import { JoinSessionDto } from '@common/dtos/session/session.dto';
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

    private readonly socketService = inject(SocketService);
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

        const dto: JoinSessionDto = {
            sessionId: this.sanitizeAccessCode(accessCode),
            playerName: 'Player',
            playerAvatar: 'Default',
        };

        this.socketService.joinSession(dto);

        return this.socketService.onSessionJoined().pipe(
            map((response) => {
                if (response.success) {
                    return { success: true, accessCode };
                }
                this.setError(response.message || JOIN_SESSION_ERRORS.defaultFailure);
                return { success: false, accessCode };
            }),
            catchError(() => {
                this.setError(JOIN_SESSION_ERRORS.unexpected);
                return of({ success: false, accessCode });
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
