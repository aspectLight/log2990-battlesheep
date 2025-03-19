import { computed, inject, Injectable, OnDestroy, Signal, signal } from '@angular/core';
import { ROUTES } from '@app/constants/routes.constants';
import { UserRole } from '@app/enums/connection.enum';
import { NavigationRequest } from '@app/interfaces/player.interface';
import { CharacterCreationParams } from '@app/models/character';
import { LobbyCreationParams } from '@app/models/lobby';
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

    private readonly errorMessageSignal = signal<string | null>(null);
    private readonly isLoadingSignal = signal<boolean>(false);
    private readonly isAvatarTakenSignal = signal<boolean>(false);
    private readonly sessionErrorMessageSignal = signal<string | null>(null);
    private readonly sessionLoadingSignal = signal<boolean>(false);
    private readonly errorReasonSignal = signal<RoomFailureReason | null>(null);
    private readonly isCharacterConfirmedSignal = signal<boolean>(false);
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
        this.validatePrerequisites();
        this.prepareCharacterState();

        return this.userRoleService.isCreator() ? this.createRoomWithCharacter() : this.processParticipantCharacter();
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

        return this.claimAvatarAndUpdateState(roomId, character.avatar);
    }

    isRoomFull(): boolean {
        return this.errorReason() === RoomFailureReason.RoomFull;
    }

    isRoomLocked(): boolean {
        return this.errorReason() === RoomFailureReason.RoomLocked;
    }

    cleanup(): void {
        this.characterBuilderService.resetCharacter();
        this.avatarAvailability.resetClaimedAvatar();
        this.sessionLoadingSignal.set(false);
        this.sessionErrorMessageSignal.set(null);
        this.errorReasonSignal.set(null);
        this.isCharacterConfirmedSignal.set(false);
        this.isAvatarTakenSignal.set(false);
        this.errorMessageSignal.set(null);
        this.isLoadingSignal.set(false);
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

    private validatePrerequisites(): void {
        const socketId = this.lobbyFacade.currentPlayerId();
        if (!socketId) {
            throw new Error('Socket ID is missing');
        }

        const character = this.characterBuilderService.getCurrentCharacter();
        if (!character) {
            throw new Error('Character data is missing');
        }
    }

    private prepareCharacterState(): void {
        this.characterBuilderService.lockCharacter();
        this.isCharacterConfirmedSignal.set(true);
    }

    private processParticipantCharacter(): Observable<boolean> {
        const socketId = this.lobbyFacade.currentPlayerId();
        if (!socketId) {
            throw new Error('Socket ID is missing');
        }
        const params = this.characterBuilderService.getCharacterCreationParams(socketId);
        return this.completeCharacterCreation(params).pipe(map(() => true));
    }

    private createRoomWithCharacter(): Observable<boolean> {
        this.prepareSessionState();
        const lobbyParams = this.buildLobbyParams();
        return this.performRoomCreation(lobbyParams);
    }

    private prepareSessionState(): void {
        this.sessionLoadingSignal.set(true);
        this.sessionErrorMessageSignal.set(null);
        this.errorReasonSignal.set(null);
    }

    private buildLobbyParams(): LobbyCreationParams {
        const gameTemplateId = this.gameSelection.getSelectedGameId();
        const character = this.characterBuilderService.getCurrentCharacter();
        if (!character) {
            throw new Error('Character data is missing');
        }

        const socketId = this.lobbyFacade.currentPlayerId();
        if (!socketId) {
            throw new Error('Socket ID is missing');
        }

        return {
            gameTemplateId,
            participant: {
                id: socketId,
                name: character.name,
                avatar: character.avatar,
                attributeModifier: character.attributeModifier || Attribute.Health,
                attributes: character.attributes,
            },
        };
    }

    private performRoomCreation(lobbyParams: LobbyCreationParams): Observable<boolean> {
        return this.lobbyFacade.createRoom(lobbyParams).pipe(
            tap(() => this.sessionLoadingSignal.set(false)),
            catchError((error: Error) => {
                this.handleRoomCreationError(error);
                throw error;
            }),
            map(() => true),
        );
    }

    private handleRoomCreationError(error: Error): void {
        this.sessionLoadingSignal.set(false);
        this.sessionErrorMessageSignal.set(error.message);
        this.processErrorReason(error.message);
    }

    private completeCharacterCreation(params: CharacterCreationParams): Observable<void> {
        this.prepareSessionState();
        return this.executeCharacterCreation(params);
    }

    private executeCharacterCreation(params: CharacterCreationParams): Observable<void> {
        return this.lobbyFacade.completeCharacterCreation(params).pipe(
            tap(() => this.sessionLoadingSignal.set(false)),
            catchError((error: Error) => {
                this.handleCharacterCreationError(error);
                throw error;
            }),
        );
    }

    private handleCharacterCreationError(error: Error): void {
        this.sessionLoadingSignal.set(false);
        this.sessionErrorMessageSignal.set(error.message);
        this.processErrorReason(error.message);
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
            tap((success) => this.handleAvatarClaimResult(success)),
            catchError((error) => this.handleAvatarClaimError(error)),
        );
    }

    private handleAvatarClaimResult(success: boolean): void {
        this.isLoadingSignal.set(false);
        if (success) {
            this.characterBuilderService.lockCharacter();
            this.isCharacterConfirmedSignal.set(true);
        } else {
            this.handleFailedAvatarClaim();
        }
    }

    private handleFailedAvatarClaim(): void {
        this.errorMessageSignal.set('Failed to claim the selected avatar. It may have been chosen by another player.');
        this.isAvatarTakenSignal.set(true);
    }

    private handleAvatarClaimError(error: any): Observable<boolean> {
        this.isLoadingSignal.set(false);
        this.errorMessageSignal.set('Failed to confirm character: ' + (error.message || 'Unknown error'));
        return from([false]);
    }
}
