import { computed, inject, Injectable, OnDestroy, Signal, signal } from '@angular/core';
import { ROUTES } from '@app/constants/routes.constants';
import { UserRole } from '@app/enums/connection.enum';
import { RoomStatusType } from '@app/enums/room-status.enum';
import { CharacterCreationParams, NavigationRequest } from '@app/interfaces/player.interface';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { GameSelectionService } from '@app/services/game-selection/game-selection.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { catchError, from, map, Observable, Subject, tap } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CharacterCreationService implements OnDestroy {
    readonly isCharacterLocked: Signal<boolean>;
    readonly isCharacterValid: Signal<boolean>;
    readonly errorMessage: Signal<string | null>;
    readonly isLoading: Signal<boolean>;
    readonly userRole: Signal<UserRole>;
    readonly isAvatarTaken: Signal<boolean>;
    readonly canCreateCharacter: Signal<boolean>;
    readonly hasRoom: Signal<boolean>;
    readonly sessionErrorMessage: Signal<string | null>;
    readonly sessionLoading: Signal<boolean>;
    readonly errorReason: Signal<RoomFailureReason | null>;
    readonly isCharacterConfirmed: Signal<boolean>;

    readonly roomStatusType: Signal<RoomStatusType | null>;
    readonly isRoomFull: Signal<boolean>;
    readonly isRoomLocked: Signal<boolean>;
    readonly isRoomAvailable: Signal<boolean>;

    private readonly errorMessageSignal = signal<string | null>(null);
    private readonly isLoadingSignal = signal<boolean>(false);
    private readonly isAvatarTakenSignal = signal<boolean>(false);
    private readonly sessionErrorMessageSignal = signal<string | null>(null);
    private readonly sessionLoadingSignal = signal<boolean>(false);
    private readonly errorReasonSignal = signal<RoomFailureReason | null>(null);
    private readonly isCharacterConfirmedSignal = signal<boolean>(false);
    private readonly roomStatusTypeSignal = signal<RoomStatusType | null>(null);
    private readonly destroy$ = new Subject<void>();

    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly gameSelection = inject(GameSelectionService);
    private readonly avatarAvailability = inject(AvatarAvailabilityService);

    private readonly navigationRequest = new Subject<NavigationRequest>();

    constructor() {
        this.isCharacterLocked = computed(() => this.characterBuilderService.isCharacterLocked());
        this.isCharacterValid = computed(() => this.characterBuilderService.isCharacterValid());
        this.errorMessage = computed(() => this.errorMessageSignal());
        this.isLoading = computed(() => this.isLoadingSignal());
        this.userRole = computed(() => (this.userRoleService.isCreator() ? UserRole.Creator : UserRole.Participant));
        this.isAvatarTaken = computed(() => this.isAvatarTakenSignal());
        this.canCreateCharacter = computed(() => this.isCharacterValid() && !this.isAvatarTaken() && !this.isLoading());
        this.hasRoom = computed(() => this.lobbyFacade.roomId() !== null);
        this.sessionErrorMessage = computed(() => this.sessionErrorMessageSignal());
        this.sessionLoading = computed(() => this.sessionLoadingSignal());
        this.errorReason = computed(() => this.errorReasonSignal());
        this.isCharacterConfirmed = computed(() => this.isCharacterConfirmedSignal());

        this.roomStatusType = computed(() => this.roomStatusTypeSignal());
        this.isRoomFull = computed(() => this.roomStatusTypeSignal() === RoomStatusType.Full);
        this.isRoomLocked = computed(() => this.roomStatusTypeSignal() === RoomStatusType.Locked);
        this.isRoomAvailable = computed(() => this.roomStatusTypeSignal() === null);
    }

    get roomId(): Signal<string | null> {
        return this.lobbyFacade.roomId;
    }

    getNavigationRequests(): Observable<NavigationRequest> {
        return this.navigationRequest.asObservable();
    }

    getReturnRoute(): string {
        return this.getTargetRouteBasedOnRole();
    }

    getWaitingRoomRoute(): string {
        return ROUTES.waitingRoom;
    }

    handleCharacterCreation(): Observable<boolean> {
        const socketId = this.lobbyFacade.currentPlayerId();
        const character = this.characterBuilderService.getCurrentCharacter();

        if (!socketId) {
            throw new Error('Socket ID is missing');
        }

        if (!character) {
            throw new Error('Character data is missing');
        }

        this.characterBuilderService.lockCharacter();
        this.isCharacterConfirmedSignal.set(true);

        const params = this.characterBuilderService.getCharacterCreationParams(socketId);

        if (this.userRoleService.isCreator()) {
            return this.createRoomWithCharacter();
        }

        return this.completeCharacterCreation(params).pipe(map(() => true));
    }

    confirmCharacter(): Observable<boolean> {
        this.isLoadingSignal.set(true);
        this.errorMessageSignal.set(null);

        const roomId = this.lobbyFacade.roomId();
        const character = this.characterBuilderService.getCurrentCharacter();

        if (!roomId) {
            this.isLoadingSignal.set(false);
            this.errorMessageSignal.set('Missing room information');
            return from([false]);
        }

        if (!character.avatar) {
            this.isLoadingSignal.set(false);
            this.errorMessageSignal.set('Aucun avatar sélectionné');
            return from([false]);
        }

        return this.claimAvatarAndUpdateState(roomId, character.avatar);
    }

    setRoomStatus(status: RoomStatusType | null): void {
        if (status === RoomStatusType.Locked && this.isRoomFull()) {
            return;
        }
        this.roomStatusTypeSignal.set(status);
    }

    clearRoomStatus(): void {
        this.roomStatusTypeSignal.set(null);
    }

    cleanup(): void {
        this.characterBuilderService.resetCharacter();
        this.avatarAvailability.reset();
        this.sessionLoadingSignal.set(false);
        this.sessionErrorMessageSignal.set(null);
        this.errorReasonSignal.set(null);
        this.roomStatusTypeSignal.set(null);
        this.destroy$.next();
        this.destroy$.complete();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private getTargetRouteBasedOnRole(): string {
        return this.userRoleService.isCreator() ? ROUTES.games : ROUTES.joinSession;
    }

    private createRoomWithCharacter(): Observable<boolean> {
        this.sessionLoadingSignal.set(true);
        this.sessionErrorMessageSignal.set(null);
        this.errorReasonSignal.set(null);
        const gameTemplateId = this.gameSelection.getSelectedGameId();
        const character = this.characterBuilderService.getCurrentCharacter();
        if (!character) {
            throw new Error('Character data is missing');
        }
        if (!character.avatar) {
            throw new Error('Avatar must be selected');
        }
        const socketId = this.lobbyFacade.currentPlayerId();
        if (!socketId) {
            throw new Error('Socket ID is missing');
        }
        const lobbyParams = {
            gameTemplateId,
            participant: {
                id: socketId,
                name: character.name,
                avatar: character.avatar,
                attributeModifier: character.attributeModifier || Attribute.Health,
                attributes: character.attributes,
            },
        };

        return this.lobbyFacade.createRoom(lobbyParams).pipe(
            tap(() => this.sessionLoadingSignal.set(false)),
            catchError((error: Error) => {
                this.sessionLoadingSignal.set(false);
                this.sessionErrorMessageSignal.set(error.message);
                this.processErrorReason(error.message);
                throw error;
            }),
            map(() => true),
        );
    }

    private completeCharacterCreation(params: CharacterCreationParams): Observable<void> {
        this.sessionLoadingSignal.set(true);
        this.sessionErrorMessageSignal.set(null);
        this.errorReasonSignal.set(null);
        return this.lobbyFacade.completeCharacterCreation(params).pipe(
            tap(() => this.sessionLoadingSignal.set(false)),
            catchError((error: Error) => {
                this.sessionLoadingSignal.set(false);
                this.sessionErrorMessageSignal.set(error.message);
                this.processErrorReason(error.message);
                throw error;
            }),
        );
    }

    private processErrorReason(errorMessage: string): void {
        if (errorMessage.includes(RoomFailureReason.RoomFull)) {
            this.errorReasonSignal.set(RoomFailureReason.RoomFull);
        } else if (errorMessage.includes(RoomFailureReason.RoomLocked)) {
            this.errorReasonSignal.set(RoomFailureReason.RoomLocked);
        } else {
            this.errorReasonSignal.set(null);
        }
    }

    private claimAvatarAndUpdateState(roomId: string, avatar: Avatar): Observable<boolean> {
        return from(this.avatarAvailability.claimAvatar(roomId, avatar)).pipe(
            tap((success) => {
                this.isLoadingSignal.set(false);
                if (success) {
                    this.characterBuilderService.lockCharacter();
                    this.isCharacterConfirmedSignal.set(true);
                } else {
                    this.errorMessageSignal.set('Failed to claim the selected avatar. It may have been chosen by another player.');
                    this.isAvatarTakenSignal.set(true);
                }
            }),
            catchError((error) => {
                this.isLoadingSignal.set(false);
                this.errorMessageSignal.set('Failed to confirm character: ' + (error.message || 'Unknown error'));
                return from([false]);
            }),
        );
    }
}
