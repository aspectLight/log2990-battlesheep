import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ROUTES } from '@app/constants/routes.constants';
import { RoomStatusType } from '@app/enums/session.enum';
import { CharacterSessionBuilder } from '@app/interfaces/player/character.interface';
import { NavigationRequest } from '@app/interfaces/player/player-state.interface';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { CharacterConfirmationService } from '@app/services/character-confirmation/character-confirmation.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { RoomCreationService } from '@app/services/room-creation/room-creation.service';
import { RoomStatusService } from '@app/services/room-status/room-status.service';
import { SessionStateService } from '@app/services/session-state/session-state.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { of, throwError } from 'rxjs';
import { CharacterCreationService } from './character-creation.service';

enum UserRole {
    Creator = 'CREATOR',
    Participant = 'PARTICIPANT',
}

/* eslint-disable max-lines */
fdescribe('CharacterCreationService', () => {
    let service: CharacterCreationService;
    let characterBuilderMock: jasmine.SpyObj<CharacterBuilderService>;
    let characterConfirmationMock: jasmine.SpyObj<CharacterConfirmationService>;
    let sessionStateMock: jasmine.SpyObj<SessionStateService>;
    let roomStatusMock: jasmine.SpyObj<RoomStatusService>;
    let roomCreationMock: jasmine.SpyObj<RoomCreationService>;
    let userRoleServiceMock: jasmine.SpyObj<UserRoleService>;
    let avatarAvailabilityMock: jasmine.SpyObj<AvatarAvailabilityService>;
    let lobbyFacadeMock: jasmine.SpyObj<LobbyFacadeService>;

    // Mock signals
    const isCharacterLockedSignal = signal(false);
    const isCharacterValidSignal = signal(true);
    const errorMessageSignal = signal<string | null>(null);
    const isLoadingSignal = signal(false);
    const isAvatarTakenSignal = signal(false);
    const canCreateCharacterSignal = signal(true);
    const isCharacterConfirmedSignal = signal(false);
    const userRoleSignal = signal(UserRole.Creator);
    const hasRoomSignal = signal(false);
    const sessionErrorMessageSignal = signal<string | null>(null);
    const sessionLoadingSignal = signal(false);
    const errorReasonSignal = signal<string | null>(null);
    const roomStatusTypeSignal = signal<RoomStatusType | null>(null);
    const isRoomFullSignal = signal(false);
    const isRoomLockedSignal = signal(false);
    const isRoomAvailableSignal = signal(true);

    beforeEach(() => {
        characterBuilderMock = jasmine.createSpyObj('CharacterBuilderService', ['resetCharacter']);

        characterConfirmationMock = jasmine.createSpyObj(
            'CharacterConfirmationService',
            ['confirmCharacter', 'lockCharacter', 'getCurrentCharacter', 'getCharacterCreationParams', 'resetState'],
            {
                isCharacterLocked: isCharacterLockedSignal,
                isCharacterValid: isCharacterValidSignal,
                errorMessage: errorMessageSignal,
                isLoading: isLoadingSignal,
                isAvatarTaken: isAvatarTakenSignal,
                canCreateCharacter: canCreateCharacterSignal,
                isCharacterConfirmed: isCharacterConfirmedSignal,
            },
        );

        sessionStateMock = jasmine.createSpyObj(
            'SessionStateService',
            [
                'getCurrentPlayerId',
                'getRoomId',
                'getNavigationRequests',
                'getReturnRoute',
                'getWaitingRoomRoute',
                'setSessionLoading',
                'setSessionError',
                'setErrorReason',
                'processErrorReason',
                'resetState',
            ],
            {
                userRole: userRoleSignal,
                hasRoom: hasRoomSignal,
                sessionErrorMessage: sessionErrorMessageSignal,
                sessionLoading: sessionLoadingSignal,
                errorReason: errorReasonSignal,
            },
        );

        roomStatusMock = jasmine.createSpyObj('RoomStatusService', ['setRoomStatus', 'clearRoomStatus'], {
            roomStatusType: roomStatusTypeSignal,
            isRoomFull: isRoomFullSignal,
            isRoomLocked: isRoomLockedSignal,
            isRoomAvailable: isRoomAvailableSignal,
        });

        roomCreationMock = jasmine.createSpyObj('RoomCreationService', ['createRoomWithCharacter']);

        userRoleServiceMock = jasmine.createSpyObj('UserRoleService', ['isCreator']);

        avatarAvailabilityMock = jasmine.createSpyObj('AvatarAvailabilityService', ['reset']);

        lobbyFacadeMock = jasmine.createSpyObj('LobbyFacadeService', ['completeCharacterCreation']);

        TestBed.configureTestingModule({
            providers: [
                CharacterCreationService,
                { provide: CharacterBuilderService, useValue: characterBuilderMock },
                { provide: CharacterConfirmationService, useValue: characterConfirmationMock },
                { provide: SessionStateService, useValue: sessionStateMock },
                { provide: RoomStatusService, useValue: roomStatusMock },
                { provide: RoomCreationService, useValue: roomCreationMock },
                { provide: UserRoleService, useValue: userRoleServiceMock },
                { provide: AvatarAvailabilityService, useValue: avatarAvailabilityMock },
                { provide: LobbyFacadeService, useValue: lobbyFacadeMock },
            ],
        });

        service = TestBed.inject(CharacterCreationService);

        // Set default mock values
        userRoleServiceMock.isCreator.and.returnValue(true);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('getters', () => {
        it('should return isCharacterLocked from characterConfirmation', () => {
            expect(service.isCharacterLocked).toBe(isCharacterLockedSignal);
        });

        it('should return isCharacterValid from characterConfirmation', () => {
            expect(service.isCharacterValid).toBe(isCharacterValidSignal);
        });

        it('should return errorMessage from characterConfirmation', () => {
            expect(service.errorMessage).toBe(errorMessageSignal);
        });

        it('should return isLoading from characterConfirmation', () => {
            expect(service.isLoading).toBe(isLoadingSignal);
        });

        it('should return isAvatarTaken from characterConfirmation', () => {
            expect(service.isAvatarTaken).toBe(isAvatarTakenSignal);
        });

        it('should return canCreateCharacter from characterConfirmation', () => {
            expect(service.canCreateCharacter).toBe(canCreateCharacterSignal);
        });

        it('should return isCharacterConfirmed from characterConfirmation', () => {
            expect(service.isCharacterConfirmed).toBe(isCharacterConfirmedSignal);
        });

        it('should return userRole from sessionState', () => {
            expect(service.userRole).toBe(userRoleSignal);
        });

        it('should return hasRoom from sessionState', () => {
            expect(service.hasRoom).toBe(hasRoomSignal);
        });

        it('should return sessionErrorMessage from sessionState', () => {
            expect(service.sessionErrorMessage).toBe(sessionErrorMessageSignal);
        });

        it('should return sessionLoading from sessionState', () => {
            expect(service.sessionLoading).toBe(sessionLoadingSignal);
        });

        it('should return errorReason from sessionState', () => {
            expect(service.errorReason).toBe(errorReasonSignal);
        });

        it('should return roomStatusType from roomStatus', () => {
            expect(service.roomStatusType).toBe(roomStatusTypeSignal);
        });

        it('should return isRoomFull from roomStatus', () => {
            expect(service.isRoomFull).toBe(isRoomFullSignal);
        });

        it('should return isRoomLocked from roomStatus', () => {
            expect(service.isRoomLocked).toBe(isRoomLockedSignal);
        });

        it('should return isRoomAvailable from roomStatus', () => {
            expect(service.isRoomAvailable).toBe(isRoomAvailableSignal);
        });
    });

    describe('utility methods', () => {
        it('should get roomId from sessionState', () => {
            sessionStateMock.getRoomId.and.returnValue('test-room-id');
            expect(service.roomId).toBe(sessionStateMock.getRoomId());
        });

        it('should delegate getNavigationRequests to sessionState', () => {
            const mockObservable = of({ route: 'test-route' } as NavigationRequest);
            sessionStateMock.getNavigationRequests.and.returnValue(mockObservable);

            service.getNavigationRequests().subscribe((request) => {
                expect(request).toEqual({ route: 'test-route' });
            });

            expect(sessionStateMock.getNavigationRequests).toHaveBeenCalled();
        });

        it('should delegate getReturnRoute to sessionState', () => {
            sessionStateMock.getReturnRoute.and.returnValue(ROUTES.games);
            expect(service.getReturnRoute()).toBe(ROUTES.games);
            expect(sessionStateMock.getReturnRoute).toHaveBeenCalled();
        });

        it('should delegate getWaitingRoomRoute to sessionState', () => {
            sessionStateMock.getWaitingRoomRoute.and.returnValue(ROUTES.waitingRoom);
            expect(service.getWaitingRoomRoute()).toBe(ROUTES.waitingRoom);
            expect(sessionStateMock.getWaitingRoomRoute).toHaveBeenCalled();
        });

        it('should delegate setRoomStatus to roomStatus', () => {
            const status: RoomStatusType = RoomStatusType.Locked;
            service.setRoomStatus(status);
            expect(roomStatusMock.setRoomStatus).toHaveBeenCalledWith(status);
        });

        it('should delegate clearRoomStatus to roomStatus', () => {
            service.clearRoomStatus();
            expect(roomStatusMock.clearRoomStatus).toHaveBeenCalled();
        });
    });

    describe('handleCharacterCreation', () => {
        const mockCharacter: CharacterSessionBuilder = {
            name: 'Test Character',
            avatar: Avatar.BlueArcher,
            attributes: {
                [Attribute.Health]: 5,
                [Attribute.Speed]: 5,
                [Attribute.Attack]: 5,
                [Attribute.Defense]: 5,
            },
            attributeModifier: Attribute.Health,
        };

        const mockParams = {
            playerId: 'socket-123',
            name: 'Test Character',
            avatar: Avatar.BlueArcher,
            attributeModifier: Attribute.Health,
            attributes: {
                [Attribute.Health]: 5,
                [Attribute.Speed]: 5,
                [Attribute.Attack]: 5,
                [Attribute.Defense]: 5,
            },
        };

        beforeEach(() => {
            sessionStateMock.getCurrentPlayerId.and.returnValue('socket-123');
            characterConfirmationMock.getCurrentCharacter.and.returnValue(mockCharacter);
            characterConfirmationMock.getCharacterCreationParams.and.returnValue(mockParams);
        });

        it('should throw error if socket ID is missing', () => {
            sessionStateMock.getCurrentPlayerId.and.returnValue(null);
            expect(() => service.handleCharacterCreation()).toThrowError('Identifiant de socket manquant');
        });

        it('should throw error if character is missing', () => {
            const nullCharacter = undefined as unknown as CharacterSessionBuilder;
            characterConfirmationMock.getCurrentCharacter.and.returnValue(nullCharacter);
            expect(() => service.handleCharacterCreation()).toThrowError();
        });

        it('should lock character', async () => {
            roomCreationMock.createRoomWithCharacter.and.returnValue(of(true));

            let completed = false;
            service.handleCharacterCreation().subscribe({
                next: () => (completed = true),
                error: () => (completed = true),
            });

            await new Promise((resolve) => setTimeout(resolve, 0));

            expect(completed).toBe(true);
            expect(characterConfirmationMock.lockCharacter).toHaveBeenCalled();
        });

        it('should call createRoomWithCharacter for creator role', async () => {
            userRoleServiceMock.isCreator.and.returnValue(true);
            roomCreationMock.createRoomWithCharacter.and.returnValue(of(true));

            let completed = false;
            let result: boolean | undefined;

            service.handleCharacterCreation().subscribe({
                next: (res) => {
                    result = res;
                    completed = true;
                },
                error: () => (completed = true),
            });

            await new Promise((resolve) => setTimeout(resolve, 0));

            expect(completed).toBe(true);
            expect(roomCreationMock.createRoomWithCharacter).toHaveBeenCalled();
            expect(result).toBe(true);
        });

        it('should call completeCharacterCreation for participant role', async () => {
            userRoleServiceMock.isCreator.and.returnValue(false);
            lobbyFacadeMock.completeCharacterCreation.and.returnValue(of(void 0));

            let completed = false;
            let result: boolean | undefined;

            service.handleCharacterCreation().subscribe({
                next: (res) => {
                    result = res;
                    completed = true;
                },
                error: () => (completed = true),
            });

            await new Promise((resolve) => setTimeout(resolve, 0));

            expect(completed).toBe(true);
            expect(lobbyFacadeMock.completeCharacterCreation).toHaveBeenCalledWith(mockParams);
            expect(result).toBe(true);
        });

        it('should handle errors during character creation for participant', async () => {
            userRoleServiceMock.isCreator.and.returnValue(false);
            const error = new Error('Test error');
            lobbyFacadeMock.completeCharacterCreation.and.returnValue(throwError(() => error));

            let errorCaught = false;
            let errorObj: unknown = null;

            service.handleCharacterCreation().subscribe({
                next: () => fail('Should have thrown error'),
                error: (err) => {
                    errorCaught = true;
                    errorObj = err;
                },
            });

            await new Promise((resolve) => setTimeout(resolve, 0));

            expect(errorCaught).toBe(true);
            expect(errorObj).toBe(error);
            expect(sessionStateMock.setSessionLoading).toHaveBeenCalledWith(false);
            expect(sessionStateMock.setSessionError).toHaveBeenCalledWith(error.message);
            expect(sessionStateMock.processErrorReason).toHaveBeenCalledWith(error.message);
        });
    });

    describe('confirmCharacter', () => {
        it('should delegate to characterConfirmation.confirmCharacter', () => {
            characterConfirmationMock.confirmCharacter.and.returnValue(of(true));

            let result: boolean | undefined;
            service.confirmCharacter().subscribe((res) => (result = res));

            expect(characterConfirmationMock.confirmCharacter).toHaveBeenCalled();
            expect(result).toBeTrue();
        });
    });

    describe('cleanup', () => {
        it('should reset all services', () => {
            service.cleanup();

            expect(characterBuilderMock.resetCharacter).toHaveBeenCalled();
            expect(avatarAvailabilityMock.reset).toHaveBeenCalled();
            expect(sessionStateMock.resetState).toHaveBeenCalled();
            expect(roomStatusMock.clearRoomStatus).toHaveBeenCalled();
            expect(characterConfirmationMock.resetState).toHaveBeenCalled();
        });
    });
});
