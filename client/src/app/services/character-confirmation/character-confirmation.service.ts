import { computed, inject, Injectable, OnDestroy, Signal, signal, WritableSignal } from '@angular/core';
import { CHARACTER_ERROR_MESSAGES } from '@app/constants/character-errors.constants';
import { CharacterCreationParams } from '@app/interfaces/player/character.interface';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { Avatar } from '@common/enums/avatar.enum';
import { catchError, from, Observable, Subject, tap } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CharacterConfirmationService implements OnDestroy {
    readonly isCharacterLocked: Signal<boolean>;
    readonly isCharacterValid: Signal<boolean>;
    readonly errorMessage: Signal<string | null>;
    readonly isLoading: Signal<boolean>;
    readonly isAvatarTaken: Signal<boolean>;
    readonly canCreateCharacter: Signal<boolean>;
    readonly isCharacterConfirmed: Signal<boolean>;

    private readonly errorMessageSignal: WritableSignal<string | null>;
    private readonly isLoadingSignal: WritableSignal<boolean>;
    private readonly isAvatarTakenSignal: WritableSignal<boolean>;
    private readonly isCharacterConfirmedSignal: WritableSignal<boolean>;
    private readonly destroy$ = new Subject<void>();

    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly avatarAvailability = inject(AvatarAvailabilityService);

    constructor() {
        this.errorMessageSignal = signal<string | null>(null);
        this.isLoadingSignal = signal<boolean>(false);
        this.isAvatarTakenSignal = signal<boolean>(false);
        this.isCharacterConfirmedSignal = signal<boolean>(false);

        this.isCharacterLocked = computed(() => this.characterBuilderService.isCharacterLocked());
        this.isCharacterValid = computed(() => this.characterBuilderService.isCharacterValid());
        this.errorMessage = computed(() => this.errorMessageSignal());
        this.isLoading = computed(() => this.isLoadingSignal());
        this.isAvatarTaken = computed(() => this.isAvatarTakenSignal());
        this.canCreateCharacter = computed(() => {
            const isValid = this.isCharacterValid();
            const isTaken = this.isAvatarTaken();
            const isLoading = this.isLoading();
            return isValid && !isTaken && !isLoading;
        });
        this.isCharacterConfirmed = computed(() => this.isCharacterConfirmedSignal());
    }

    confirmCharacter(): Observable<boolean> {
        this.isLoadingSignal.set(true);
        this.errorMessageSignal.set(null);

        const roomId = this.lobbyFacade.roomId();
        const character = this.characterBuilderService.getCurrentCharacter();

        if (!roomId) {
            this.isLoadingSignal.set(false);
            this.errorMessageSignal.set(CHARACTER_ERROR_MESSAGES.missingRoomInfo);
            return from([false]);
        }

        if (!character.avatar) {
            this.isLoadingSignal.set(false);
            this.errorMessageSignal.set(CHARACTER_ERROR_MESSAGES.noAvatarSelected);
            return from([false]);
        }

        return this.claimAvatarAndUpdateState(roomId, character.avatar);
    }

    lockCharacter(): void {
        this.characterBuilderService.lockCharacter();
        this.isCharacterConfirmedSignal.set(true);
    }

    getCharacterCreationParams(socketId: string): CharacterCreationParams {
        return this.characterBuilderService.getCharacterCreationParams(socketId);
    }

    getCurrentCharacter() {
        return this.characterBuilderService.getCurrentCharacter();
    }

    resetState(): void {
        this.errorMessageSignal.set(null);
        this.isLoadingSignal.set(false);
        this.isAvatarTakenSignal.set(false);
        this.isCharacterConfirmedSignal.set(false);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private claimAvatarAndUpdateState(roomId: string, avatar: Avatar): Observable<boolean> {
        return from(this.avatarAvailability.claimAvatar(roomId, avatar)).pipe(
            tap((success) => {
                this.isLoadingSignal.set(false);
                if (success) {
                    this.characterBuilderService.lockCharacter();
                    this.isCharacterConfirmedSignal.set(true);
                } else {
                    this.errorMessageSignal.set(CHARACTER_ERROR_MESSAGES.failedToClaimAvatar);
                    this.isAvatarTakenSignal.set(true);
                }
            }),
            catchError((error) => {
                this.isLoadingSignal.set(false);
                this.errorMessageSignal.set(
                    // Using || instead of ?? here as we're performing boolean operations to check if any condition is true, not handling null/undefined cases
                    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
                    CHARACTER_ERROR_MESSAGES.failedToConfirmCharacter + (error.message || CHARACTER_ERROR_MESSAGES.unknownError),
                );
                return from([false]);
            }),
        );
    }
}
