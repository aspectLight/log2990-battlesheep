import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { GAME_ACCESS_CODE_CONFIG } from '@app/constants/game-session.constants';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';

@Component({
    selector: 'app-access-code-display',
    imports: [CommonModule],
    templateUrl: './access-code-display.component.html',
    styleUrl: './access-code-display.component.scss',
})
export class AccessCodeDisplayComponent {
    readonly accessCode = computed(() => this.lobbyFacade.roomId());
    readonly isCopied = computed(() => this.isCopiedSignal());
    readonly hasError = computed(() => this.errorMessageSignal() !== null);
    readonly errorMessage = computed(() => this.errorMessageSignal());
    readonly isHost = computed(() => this.lobbyFacade.isHost());

    private readonly destroyRef = inject(DestroyRef);
    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly isCopiedSignal = signal(false);
    private readonly errorMessageSignal = signal<string | null>(null);
    private readonly copyFeedbackTimeoutIdSignal = signal<number | null>(null);

    constructor() {
        this.destroyRef.onDestroy(() => {
            const timeoutId = this.copyFeedbackTimeoutIdSignal();
            if (timeoutId !== null) {
                clearTimeout(timeoutId);
            }
        });
    }

    copyToClipboard(): void {
        const code = this.accessCode();
        if (!code || !this.isHost()) return;

        if (navigator.clipboard) {
            navigator.clipboard
                .writeText(code)
                .then(() => this.showCopiedFeedback())
                .catch(() => {
                    this.unsecuredCopyToClipboard(code);
                    this.showCopiedFeedback();
                });
        } else {
            this.unsecuredCopyToClipboard(code);
            this.showCopiedFeedback();
        }
    }

    getAccessCodeDigits(): string[] {
        const code = this.accessCode();
        return code && this.isHost() ? code.split('') : [];
    }

    private unsecuredCopyToClipboard(text: string): void {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            // using deprecated execCommand to support unsecure environments
            document.execCommand('copy');
        } catch (err) {
            // Copy failed silently
        }
        document.body.removeChild(textArea);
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
        }, GAME_ACCESS_CODE_CONFIG.feedbackDurationMs);

        this.copyFeedbackTimeoutIdSignal.set(newTimeoutId);
    }
}
