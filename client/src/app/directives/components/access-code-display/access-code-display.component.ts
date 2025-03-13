import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { WaitingRoomStateManagerService } from '@app/services/waiting-room-state-manager.service';

const FEEDBACK_DURATION_MS = 2000;

/**
 * Component for displaying the access code to a waiting room
 *
 * This component uses WaitingRoomStateManagerService to access the room ID
 * and provides copy-to-clipboard functionality with visual feedback.
 * The access code is only visible to the host.
 */
@Component({
    selector: 'app-access-code-display',
    imports: [CommonModule],
    templateUrl: './access-code-display.component.html',
    styleUrl: './access-code-display.component.scss',
})
export class AccessCodeDisplayComponent {
    readonly accessCode = computed(() => this.waitingRoomService.roomId());
    readonly isCopied = computed(() => this.isCopiedSignal());
    readonly hasError = computed(() => this.errorMessageSignal() !== null);
    readonly errorMessage = computed(() => this.errorMessageSignal());
    readonly isHost = computed(() => this.waitingRoomService.isHost());

    private readonly destroyRef = inject(DestroyRef);
    private readonly waitingRoomService = inject(WaitingRoomStateManagerService);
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

        navigator.clipboard.writeText(code);
        this.showCopiedFeedback();
    }

    getAccessCodeDigits(): string[] {
        const code = this.accessCode();
        return code && this.isHost() ? code.split('') : [];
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
