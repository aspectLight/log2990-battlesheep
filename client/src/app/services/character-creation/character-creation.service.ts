import { inject, Injectable, OnDestroy } from '@angular/core';
import { CHARACTER_ERROR_MESSAGES } from '@app/constants/character-errors.constants';
import { RoomStatusType } from '@app/enums/session.enum';
import { CharacterCreationParams } from '@app/interfaces/player/character.interface';
import { NavigationRequest } from '@app/interfaces/player/player-state.interface';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { CharacterConfirmationService } from '@app/services/character-confirmation/character-confirmation.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { RoomCreationService } from '@app/services/room-creation/room-creation.service';
import { RoomStatusService } from '@app/services/room-status/room-status.service';
import { SessionStateService } from '@app/services/session-state/session-state.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { catchError, map, Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CharacterCreationService implements OnDestroy {
    private readonly characterBuilder = inject(CharacterBuilderService);
    private readonly characterConfirmation = inject(CharacterConfirmationService);
    private readonly sessionState = inject(SessionStateService);
    private readonly roomStatus = inject(RoomStatusService);
    private readonly roomCreation = inject(RoomCreationService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly avatarAvailability = inject(AvatarAvailabilityService);
    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly destroy$ = new Subject<void>();

    get isCharacterLocked() {
        return this.characterConfirmation.isCharacterLocked;
    }
    get isCharacterValid() {
        return this.characterConfirmation.isCharacterValid;
    }
    get errorMessage() {
        return this.characterConfirmation.errorMessage;
    }
    get isLoading() {
        return this.characterConfirmation.isLoading;
    }
    get isAvatarTaken() {
        return this.characterConfirmation.isAvatarTaken;
    }
    get canCreateCharacter() {
        return this.characterConfirmation.canCreateCharacter;
    }
    get isCharacterConfirmed() {
        return this.characterConfirmation.isCharacterConfirmed;
    }
    get userRole() {
        return this.sessionState.userRole;
    }
    get hasRoom() {
        return this.sessionState.hasRoom;
    }
    get sessionErrorMessage() {
        return this.sessionState.sessionErrorMessage;
    }
    get sessionLoading() {
        return this.sessionState.sessionLoading;
    }
    get errorReason() {
        return this.sessionState.errorReason;
    }
    get roomStatusType() {
        return this.roomStatus.roomStatusType;
    }
    get isRoomFull() {
        return this.roomStatus.isRoomFull;
    }
    get isRoomLocked() {
        return this.roomStatus.isRoomLocked;
    }
    get isRoomAvailable() {
        return this.roomStatus.isRoomAvailable;
    }

    get roomId() {
        return this.sessionState.getRoomId();
    }

    getNavigationRequests(): Observable<NavigationRequest> {
        return this.sessionState.getNavigationRequests();
    }

    getReturnRoute(): string {
        return this.sessionState.getReturnRoute();
    }

    getWaitingRoomRoute(): string {
        return this.sessionState.getWaitingRoomRoute();
    }

    handleCharacterCreation(): Observable<boolean> {
        const socketId = this.sessionState.getCurrentPlayerId();
        const character = this.characterConfirmation.getCurrentCharacter();

        if (!socketId) {
            throw new Error(CHARACTER_ERROR_MESSAGES.socketIdMissing);
        }

        if (!character) {
            throw new Error(CHARACTER_ERROR_MESSAGES.missingData);
        }

        this.characterConfirmation.lockCharacter();

        const params = this.characterConfirmation.getCharacterCreationParams(socketId);

        if (this.userRoleService.isCreator()) {
            return this.roomCreation.createRoomWithCharacter();
        }

        return this.completeCharacterCreation(params).pipe(map(() => true));
    }

    confirmCharacter(): Observable<boolean> {
        return this.characterConfirmation.confirmCharacter();
    }

    setRoomStatus(status: RoomStatusType | null): void {
        this.roomStatus.setRoomStatus(status);
    }

    clearRoomStatus(): void {
        this.roomStatus.clearRoomStatus();
    }

    cleanup(): void {
        this.characterBuilder.resetCharacter();
        this.avatarAvailability.reset();
        this.sessionState.resetState();
        this.roomStatus.clearRoomStatus();
        this.characterConfirmation.resetState();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private completeCharacterCreation(params: CharacterCreationParams): Observable<unknown> {
        this.sessionState.setSessionLoading(true);
        this.sessionState.setSessionError(null);
        this.sessionState.setErrorReason(null);

        return this.lobbyFacade.completeCharacterCreation(params).pipe(
            catchError((error: Error) => {
                this.sessionState.setSessionLoading(false);
                this.sessionState.setSessionError(error.message);
                this.sessionState.processErrorReason(error.message);
                throw error;
            }),
        );
    }
}
