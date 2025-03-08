import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, WritableSignal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GameSessionService } from '@app/services/game/session/game-session.service';

const FEEDBACK_DURATION_MS = 2000;
const ROOM_CREATION_ERROR = 'Erreur lors de la création de la salle';

interface RoomCreationResponse {
    roomId: string;
}

interface RoomError {
    statusCode: number;
    message: string;
}
@Component({
    selector: 'app-access-code-display',
    imports: [CommonModule],
    templateUrl: './access-code-display.component.html',
    styleUrl: './access-code-display.component.scss',
})
export class AccessCodeDisplayComponent implements OnInit {
    readonly accessCode = computed<string | null>(() => this.accessCodeSignal());
    readonly hasError = computed<boolean>(() => this.hasErrorSignal());
    readonly isCopied = computed<boolean>(() => this.isCopiedSignal());
    readonly errorMessage = computed<string | null>(() => this.errorMessageSignal());

    private readonly destroyRef = inject(DestroyRef);
    private readonly gameSessionService = inject(GameSessionService);

    private readonly accessCodeSignal: WritableSignal<string | null>;
    private readonly hasErrorSignal: WritableSignal<boolean>;
    private readonly isCopiedSignal: WritableSignal<boolean>;
    private readonly errorMessageSignal: WritableSignal<string | null>;
    private readonly isInitializedSignal: WritableSignal<boolean>;
    private readonly copyFeedbackTimeoutIdSignal: WritableSignal<number | null>;

    constructor() {
        this.accessCodeSignal = signal<string | null>(null);
        this.hasErrorSignal = signal<boolean>(false);
        this.isCopiedSignal = signal<boolean>(false);
        this.errorMessageSignal = signal<string | null>(null);
        this.isInitializedSignal = signal<boolean>(false);
        this.copyFeedbackTimeoutIdSignal = signal<number | null>(null);

        this.initializeExistingCode();

        this.destroyRef.onDestroy(() => {
            const timeoutId = this.copyFeedbackTimeoutIdSignal();
            if (timeoutId !== null) {
                clearTimeout(timeoutId);
            }
        });
    }

    ngOnInit(): void {
        if (!this.isInitializedSignal()) {
            this.isInitializedSignal.set(true);
            if (!this.accessCode()) {
                this.initializeRoom();
            }
        }
    }

    copyToClipboard(): void {
        const code = this.accessCode();
        if (!code) return;

        navigator.clipboard.writeText(code);
        this.showCopiedFeedback();
    }

    getAccessCodeDigits(): string[] {
        const code = this.accessCode();
        return code ? code.split('') : [];
    }

    private initializeExistingCode(): void {
        const existingCode = this.gameSessionService.getAccessCode();
        if (existingCode) {
            this.accessCodeSignal.set(existingCode);
        }
    }

    private initializeRoom(): void {
        this.gameSessionService
            .createRoom()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (result: RoomCreationResponse) => {
                    this.accessCodeSignal.set(result.roomId);
                    this.hasErrorSignal.set(false);
                    this.errorMessageSignal.set(null);
                },
                error: (error: RoomError) => {
                    this.hasErrorSignal.set(true);
                    this.errorMessageSignal.set(error.message || ROOM_CREATION_ERROR);
                },
            });
    }

    private showCopiedFeedback(): void {
        const currentTimeoutId = this.copyFeedbackTimeoutIdSignal();
        if (currentTimeoutId !== null) {
            clearTimeout(currentTimeoutId);
        }

        this.isCopiedSignal.set(true);
        const newTimeoutId = window.setTimeout(() => {
            this.isCopiedSignal.set(false);
            this.copyFeedbackTimeoutIdSignal.set(null);
        }, FEEDBACK_DURATION_MS);

        this.copyFeedbackTimeoutIdSignal.set(newTimeoutId);
    }
}
