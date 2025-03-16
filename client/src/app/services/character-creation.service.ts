import { computed, inject, Injectable, OnDestroy, Signal, signal } from '@angular/core';
import { ROUTES } from '@app/constants/routes.constants';
import { UserRole } from '@app/enums/connection.enum';
import { NavigationRequest } from '@app/interfaces/player.interface';
import { CharacterCreationParams } from '@app/model/character';
import { RoomFailureReason } from '@common/dto/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { catchError, map, Observable, Subject, tap } from 'rxjs';
import { CharacterBuilderService } from './character-builder.service';
import { GameSelectionService } from './game-selection.service';
import { LobbyFacadeService } from './lobby/lobby-facade.service';
import { UserRoleService } from './user-role.service';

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

    private readonly errorMessageSignal = signal<string | null>(null);
    private readonly isLoadingSignal = signal<boolean>(false);
    private readonly isAvatarTakenSignal = signal<boolean>(false);
    private readonly sessionErrorMessageSignal = signal<string | null>(null);
    private readonly sessionLoadingSignal = signal<boolean>(false);
    private readonly errorReasonSignal = signal<RoomFailureReason | null>(null);
    private readonly destroy$ = new Subject<void>();

    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly gameSelection = inject(GameSelectionService);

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
        if (!socketId) {
            throw new Error('Socket ID is missing');
        }

        const params = this.characterBuilderService.getCharacterCreationParams(socketId);

        if (this.userRoleService.isCreator()) {
            return this.createRoomWithCharacter();
        }
        return this.completeCharacterCreation(params).pipe(map(() => true));
    }

    isRoomFull(): boolean {
        return this.errorReason() === RoomFailureReason.RoomFull;
    }

    isRoomLocked(): boolean {
        return this.errorReason() === RoomFailureReason.RoomLocked;
    }

    cleanup(): void {
        this.characterBuilderService.resetCharacter();
        this.sessionLoadingSignal.set(false);
        this.sessionErrorMessageSignal.set(null);
        this.errorReasonSignal.set(null);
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
}
