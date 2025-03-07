import { CommonModule } from '@angular/common';
import { Component, OnDestroy, inject } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { FORM_CONTROL, JoinGameResponse, JoinGameService } from '@app/services/waiting-room/join-game.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { BehaviorSubject, Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-join-game-page',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './join-game-page.component.html',
    styleUrl: './join-game-page.component.scss',
})
export class JoinGamePageComponent implements OnDestroy {
    readonly joinForm: FormGroup;
    readonly error$: Observable<string | null>;
    readonly isLoading$: BehaviorSubject<boolean>;

    private readonly joinGameService = inject(JoinGameService);
    private readonly gameSessionService = inject(GameSessionService);
    private readonly router = inject(Router);
    private readonly destroy$ = new Subject<void>();

    constructor() {
        this.joinForm = this.joinGameService.joinForm;
        this.error$ = this.joinGameService.error$;
        this.isLoading$ = new BehaviorSubject<boolean>(false);
    }

    submitForm(): void {
        if (!this.validateForm()) return;
        const accessCode = this.getAccessCode();
        this.processJoinGame(accessCode);
    }

    clearErrors(): void {
        this.joinGameService.clearError();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.isLoading$.complete();
    }

    private validateForm(): boolean {
        this.joinForm.markAllAsTouched();
        return this.joinForm.valid;
    }

    private getAccessCode(): string {
        return this.joinForm.get(FORM_CONTROL.accessCode)?.value?.toString() || '';
    }

    private processJoinGame(accessCode: string): void {
        this.setLoading(true);
        this.joinGameService
            .joinGame(accessCode)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (response) => this.handleJoinGameResponse(response),
                error: () => this.setLoading(false),
            });
    }

    private handleJoinGameResponse(response: JoinGameResponse): void {
        if (response.success) {
            this.handleSuccessfulJoin(response.accessCode);
        }
        this.setLoading(false);
    }

    private handleSuccessfulJoin(accessCode: string): void {
        this.gameSessionService.connect();
        this.gameSessionService.setAccessCode(accessCode);
        this.router.navigate([ROUTES.characterCreation]);
    }

    private setLoading(isLoading: boolean): void {
        this.isLoading$.next(isLoading);
    }
}
