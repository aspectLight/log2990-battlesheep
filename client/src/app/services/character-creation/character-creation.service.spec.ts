import { provideZoneChangeDetection } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ROUTES } from '@app/constants/routes.constants';
import { UserRole } from '@app/enums/connection.enum';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { GameSelectionService } from '@app/services/game-selection/game-selection.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { of, throwError } from 'rxjs';
import { CharacterCreationService } from './character-creation.service';

fdescribe('CharacterCreationService', () => {
    let service: CharacterCreationService;
    let characterBuilderMock: jasmine.SpyObj<CharacterBuilderService>;
    let userRoleServiceMock: jasmine.SpyObj<UserRoleService>;
    let lobbyFacadeMock: jasmine.SpyObj<LobbyFacadeService>;
    let gameSelectionMock: jasmine.SpyObj<GameSelectionService>;
    let avatarAvailabilityMock: jasmine.SpyObj<AvatarAvailabilityService>;

    const mockCharacter = {
        name: 'Test Character',
        avatar: Avatar.BluePawn,
        attributeModifier: Attribute.Health,
        attributes: { [Attribute.Health]: 5, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
    };

    beforeEach(() => {
        characterBuilderMock = jasmine.createSpyObj('CharacterBuilderService', [
            'getCharacterCreationParams',
            'getCurrentCharacter',
            'resetCharacter',
            'isCharacterLocked',
            'isCharacterValid',
            'lockCharacter',
        ]);

        userRoleServiceMock = jasmine.createSpyObj('UserRoleService', ['isCreator', 'isParticipant']);

        lobbyFacadeMock = jasmine.createSpyObj('LobbyFacadeService', ['createRoom', 'completeCharacterCreation', 'currentPlayerId', 'roomId'], {
            roomId: jasmine.createSpy('roomId').and.callFake(() => null),
        });

        gameSelectionMock = jasmine.createSpyObj('GameSelectionService', ['getSelectedGameId']);

        avatarAvailabilityMock = jasmine.createSpyObj('AvatarAvailabilityService', ['claimAvatar', 'resetClaimedAvatar']);

        TestBed.configureTestingModule({
            providers: [
                CharacterCreationService,
                { provide: CharacterBuilderService, useValue: characterBuilderMock },
                { provide: UserRoleService, useValue: userRoleServiceMock },
                { provide: LobbyFacadeService, useValue: lobbyFacadeMock },
                { provide: GameSelectionService, useValue: gameSelectionMock },
                { provide: AvatarAvailabilityService, useValue: avatarAvailabilityMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(CharacterCreationService);

        // Set default mock values
        characterBuilderMock.isCharacterLocked.and.returnValue(false);
        characterBuilderMock.isCharacterValid.and.returnValue(true);
        userRoleServiceMock.isCreator.and.returnValue(true);
        characterBuilderMock.getCurrentCharacter.and.returnValue(mockCharacter);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('computed signals', () => {
        it('should set isCharacterLocked based on characterBuilderService', () => {
            characterBuilderMock.isCharacterLocked.and.returnValue(true);
            expect(service.isCharacterLocked()).toBeTrue();
        });

        it('should return false when character is not locked', () => {
            characterBuilderMock.isCharacterLocked.and.returnValue(false);
            expect(service.isCharacterLocked()).toBeFalse();
        });

        it('should return true when character is valid', () => {
            characterBuilderMock.isCharacterValid.and.returnValue(true);
            expect(service.isCharacterValid()).toBeTrue();
        });

        it('should return false when character is not valid', () => {
            characterBuilderMock.isCharacterValid.and.returnValue(false);
            expect(service.isCharacterValid()).toBeFalse();
        });

        it('should return creator role when user is creator', () => {
            userRoleServiceMock.isCreator.and.returnValue(true);
            expect(service.userRole()).toBe(UserRole.Creator);
        });

        it('should return participant role when user is not creator', () => {
            userRoleServiceMock.isCreator.and.returnValue(false);
            expect(service.userRole()).toBe(UserRole.Participant);
        });

        it('should return true when character can be created', () => {
            characterBuilderMock.isCharacterValid.and.returnValue(true);
            (service as any).isAvatarTakenSignal.set(false);
            (service as any).isLoadingSignal.set(false);
            expect(service.canCreateCharacter()).toBeTrue();
        });

        it('should return false when character cannot be created', () => {
            characterBuilderMock.isCharacterValid.and.returnValue(false);
            (service as any).isAvatarTakenSignal.set(false);
            (service as any).isLoadingSignal.set(false);
            expect(service.canCreateCharacter()).toBeFalse();
        });

        it('should return false when room id is null', () => {
            (lobbyFacadeMock.roomId as jasmine.Spy).and.returnValue(null);
            expect(service.hasRoom()).toBeFalse();
        });

        it('should return true when room id exists', () => {
            (lobbyFacadeMock.roomId as jasmine.Spy).and.returnValue('room-123');
            expect(service.hasRoom()).toBeTrue();
        });
    });

    describe('getter methods', () => {
        it('should get roomId from lobbyFacade', () => {
            (lobbyFacadeMock.roomId as jasmine.Spy).and.returnValue('test-room-id');
            expect(service.roomId()).toBe('test-room-id');
        });

        it('should get correct return route for creator', () => {
            userRoleServiceMock.isCreator.and.returnValue(true);
            expect(service.getReturnRoute()).toBe(ROUTES.games);
        });

        it('should get correct return route for participant', () => {
            userRoleServiceMock.isCreator.and.returnValue(false);
            expect(service.getReturnRoute()).toBe(ROUTES.joinSession);
        });

        it('should get waiting room route', () => {
            expect(service.getWaitingRoomRoute()).toBe(ROUTES.waitingRoom);
        });

        it('should emit navigation requests', (done) => {
            const navigationRequest = { route: ROUTES.games };

            service.getNavigationRequests().subscribe((request) => {
                expect(request).toEqual(navigationRequest);
                done();
            });

            (service as any).navigationRequest.next(navigationRequest);
        });
    });

    describe('confirmCharacter', () => {
        const mockRoomId = 'room-123';

        beforeEach(() => {
            (lobbyFacadeMock.roomId as jasmine.Spy).and.returnValue(mockRoomId);
        });

        it('should return false when roomId is missing', fakeAsync(() => {
            (lobbyFacadeMock.roomId as jasmine.Spy).and.returnValue(null);

            let result: boolean | undefined;
            service.confirmCharacter().subscribe((res) => (result = res));
            tick();

            expect(result).toBeFalse();
            expect(service.isLoading()).toBeFalse();
            expect(service.errorMessage()).toBe('Missing room information');
        }));

        it('should call avatarAvailability.claimAvatar with correct parameters', fakeAsync(() => {
            avatarAvailabilityMock.claimAvatar.and.resolveTo(true);

            let result: boolean | undefined;
            service.confirmCharacter().subscribe((res) => (result = res));
            tick();

            expect(avatarAvailabilityMock.claimAvatar).toHaveBeenCalledWith(mockRoomId, mockCharacter.avatar);
            expect(result).toBeTrue();
        }));

        it('should lock character and set isCharacterConfirmed to true on successful claim', fakeAsync(() => {
            avatarAvailabilityMock.claimAvatar.and.resolveTo(true);

            service.confirmCharacter().subscribe();
            tick();

            expect(characterBuilderMock.lockCharacter).toHaveBeenCalled();
            expect(service.isCharacterConfirmed()).toBeTrue();
            expect(service.isLoading()).toBeFalse();
        }));

        it('should set error message and isAvatarTaken on failed claim', fakeAsync(() => {
            avatarAvailabilityMock.claimAvatar.and.resolveTo(false);

            service.confirmCharacter().subscribe();
            tick();

            expect(service.errorMessage()).toContain('Failed to claim the selected avatar');
            expect(service.isAvatarTaken()).toBeTrue();
            expect(service.isLoading()).toBeFalse();
            expect(characterBuilderMock.lockCharacter).not.toHaveBeenCalled();
        }));

        it('should handle error during avatar claim', fakeAsync(() => {
            const errorMessage = 'Network error';
            avatarAvailabilityMock.claimAvatar.and.rejectWith(new Error(errorMessage));

            let result: boolean | undefined;
            service.confirmCharacter().subscribe((res) => (result = res));
            tick();

            expect(result).toBeFalse();
            expect(service.errorMessage()).toContain('Failed to confirm character');
            expect(service.errorMessage()).toContain(errorMessage);
            expect(service.isLoading()).toBeFalse();
        }));
    });

    describe('handleCharacterCreation', () => {
        beforeEach(() => {
            lobbyFacadeMock.currentPlayerId.and.returnValue('socket-123');
        });

        it('should throw error if socket ID is missing', () => {
            lobbyFacadeMock.currentPlayerId.and.returnValue(null);

            expect(() => service.handleCharacterCreation()).toThrowError('Socket ID is missing');
        });

        it('should call createRoomWithCharacter for creator role', () => {
            userRoleServiceMock.isCreator.and.returnValue(true);

            const createRoomSpy = spyOn<any>(service, 'createRoomWithCharacter').and.returnValue(of(true));

            service.handleCharacterCreation().subscribe();

            expect(createRoomSpy).toHaveBeenCalled();
        });

        it('should call completeCharacterCreation for participant role', () => {
            const mockParams = {
                playerId: 'socket-123',
                name: 'Test Player',
                avatar: Avatar.BluePawn,
                attributeModifier: Attribute.Health,
                attributes: { [Attribute.Health]: 5, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
            };

            userRoleServiceMock.isCreator.and.returnValue(false);
            characterBuilderMock.getCharacterCreationParams.and.returnValue(mockParams);
            lobbyFacadeMock.completeCharacterCreation.and.returnValue(of(void 0));

            let result: boolean | undefined;
            service.handleCharacterCreation().subscribe((res) => (result = res));

            expect(lobbyFacadeMock.completeCharacterCreation).toHaveBeenCalledWith(mockParams);
            expect(result).toBeTrue();
        });

        it('should lock character and set isCharacterConfirmed to true', () => {
            userRoleServiceMock.isCreator.and.returnValue(true);
            spyOn<any>(service, 'createRoomWithCharacter').and.returnValue(of(true));

            service.handleCharacterCreation().subscribe();

            expect(characterBuilderMock.lockCharacter).toHaveBeenCalled();
            expect(service.isCharacterConfirmed()).toBeTrue();
        });
    });

    describe('createRoomWithCharacter', () => {
        beforeEach(() => {
            lobbyFacadeMock.currentPlayerId.and.returnValue('socket-123');
            gameSelectionMock.getSelectedGameId.and.returnValue('game-123');
        });

        it('should call createRoom with correct parameters', () => {
            lobbyFacadeMock.createRoom.and.returnValue(of(void 0));

            (service as any).createRoomWithCharacter().subscribe();

            expect(gameSelectionMock.getSelectedGameId).toHaveBeenCalled();
            expect(characterBuilderMock.getCurrentCharacter).toHaveBeenCalled();
            expect(lobbyFacadeMock.createRoom).toHaveBeenCalledWith({
                gameTemplateId: 'game-123',
                participant: {
                    id: 'socket-123',
                    name: 'Test Character',
                    avatar: Avatar.BluePawn,
                    attributeModifier: Attribute.Health,
                    attributes: { [Attribute.Health]: 5, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
                },
            });
        });

        it('should set sessionLoading to false on success', () => {
            lobbyFacadeMock.createRoom.and.returnValue(of(void 0));

            (service as any).createRoomWithCharacter().subscribe();

            expect(service.sessionLoading()).toBeFalse();
        });

        it('should handle errors and set error reason', () => {
            const errorMessage = `Failed to create room: ${RoomFailureReason.RoomFull}`;
            lobbyFacadeMock.createRoom.and.returnValue(throwError(() => new Error(errorMessage)));

            (service as any).createRoomWithCharacter().subscribe({
                error: (error: Error) => {
                    expect(error.message).toBe(errorMessage);
                    expect(service.sessionLoading()).toBeFalse();
                    expect(service.sessionErrorMessage()).toBe(errorMessage);
                    expect(service.errorReason()).toBe(RoomFailureReason.RoomFull);
                },
            });
        });

        it('should throw error if character data is missing', () => {
            characterBuilderMock.getCurrentCharacter.and.returnValue(null as any);

            expect(() => (service as any).createRoomWithCharacter().subscribe()).toThrowError('Character data is missing');
        });

        it('should throw error if socket ID is missing', () => {
            lobbyFacadeMock.currentPlayerId.and.returnValue(null);

            expect(() => (service as any).createRoomWithCharacter().subscribe()).toThrowError('Socket ID is missing');
        });
    });

    describe('completeCharacterCreation', () => {
        const mockParams = {
            playerId: 'socket-123',
            name: 'Test Player',
            avatar: Avatar.BluePawn,
            attributeModifier: Attribute.Health,
            attributes: { [Attribute.Health]: 5, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
        };

        it('should call lobbyFacade completeCharacterCreation', () => {
            lobbyFacadeMock.completeCharacterCreation.and.returnValue(of(void 0));

            (service as any).completeCharacterCreation(mockParams).subscribe();

            expect(lobbyFacadeMock.completeCharacterCreation).toHaveBeenCalledWith(mockParams);
            expect(service.sessionLoading()).toBeFalse();
        });

        it('should handle errors and set error reason', () => {
            const errorMessage = `Failed to complete character creation: ${RoomFailureReason.RoomLocked}`;
            lobbyFacadeMock.completeCharacterCreation.and.returnValue(throwError(() => new Error(errorMessage)));

            (service as any).completeCharacterCreation(mockParams).subscribe({
                error: (error: Error) => {
                    expect(error.message).toBe(errorMessage);
                    expect(service.sessionLoading()).toBeFalse();
                    expect(service.sessionErrorMessage()).toBe(errorMessage);
                    expect(service.errorReason()).toBe(RoomFailureReason.RoomLocked);
                },
            });
        });
    });

    describe('processErrorReason', () => {
        it('should set RoomFull error reason', () => {
            (service as any).processErrorReason(`Error: ${RoomFailureReason.RoomFull}`);
            expect(service.errorReason()).toBe(RoomFailureReason.RoomFull);
        });

        it('should set RoomLocked error reason', () => {
            (service as any).processErrorReason(`Error: ${RoomFailureReason.RoomLocked}`);
            expect(service.errorReason()).toBe(RoomFailureReason.RoomLocked);
        });

        it('should set null if error reason is not recognized', () => {
            (service as any).processErrorReason('Unknown error');
            expect(service.errorReason()).toBeNull();
        });
    });

    describe('room error state checks', () => {
        it('should detect if room is full', () => {
            (service as any).errorReasonSignal.set(RoomFailureReason.RoomFull);
            expect(service.isRoomFull()).toBeTrue();

            (service as any).errorReasonSignal.set(RoomFailureReason.RoomLocked);
            expect(service.isRoomFull()).toBeFalse();
        });

        it('should detect if room is locked', () => {
            (service as any).errorReasonSignal.set(RoomFailureReason.RoomLocked);
            expect(service.isRoomLocked()).toBeTrue();

            (service as any).errorReasonSignal.set(RoomFailureReason.RoomFull);
            expect(service.isRoomLocked()).toBeFalse();
        });
    });

    describe('cleanup and destroy', () => {
        it('should reset character on cleanup', () => {
            service.cleanup();

            expect(characterBuilderMock.resetCharacter).toHaveBeenCalled();
            expect(service.sessionLoading()).toBeFalse();
            expect(service.sessionErrorMessage()).toBeNull();
            expect(service.errorReason()).toBeNull();
        });

        it('should call avatarAvailability.resetClaimedAvatar during cleanup', () => {
            service.cleanup();

            expect(avatarAvailabilityMock.resetClaimedAvatar).toHaveBeenCalled();
        });

        it('should complete subjects on destroy', () => {
            const destroySpy = spyOn<any>(service['destroy$'], 'complete');

            service.ngOnDestroy();

            expect(destroySpy).toHaveBeenCalled();
        });
    });
});
