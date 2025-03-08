import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GameSessionService } from '@app/services/game/session/game-session.service';

const FEEDBACK_DURATION_MS = 2000;

@Component({
    selector: 'app-access-code-display',
    imports: [CommonModule],
    templateUrl: './access-code-display.component.html',
    styleUrl: './access-code-display.component.scss',
})
export class AccessCodeDisplayComponent implements OnInit {
    readonly accessCode = computed(() => this.accessCodeSignal());
    readonly hasError = computed(() => this.hasErrorSignal());
    readonly isCopied = computed(() => this.isCopiedSignal());

    private readonly accessCodeSignal = signal<string | null>(null);
    private readonly hasErrorSignal = signal<boolean>(false);
    private readonly isCopiedSignal = signal<boolean>(false);
    private readonly destroyRef = inject(DestroyRef);
    private isInitialized = false;

    constructor(private readonly gameSessionService: GameSessionService) {
        const existingCode = this.gameSessionService.getAccessCode();
        if (existingCode) {
            this.accessCodeSignal.set(existingCode);
        }
    }

    ngOnInit(): void {
        if (!this.isInitialized) {
            this.isInitialized = true;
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

    private initializeRoom(): void {
        this.gameSessionService
            .createRoom()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (result) => {
                    this.accessCodeSignal.set(result.roomId);
                    this.hasErrorSignal.set(false);
                },
                error: () => this.hasErrorSignal.set(true),
            });
    }

    private showCopiedFeedback(): void {
        this.isCopiedSignal.set(true);
        setTimeout(() => this.isCopiedSignal.set(false), FEEDBACK_DURATION_MS);
    }
}
