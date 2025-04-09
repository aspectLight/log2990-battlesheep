// import { TestBed } from '@angular/core/testing';
// import { ROUTES } from '@app/constants/routes.constants';
// import { UserRole } from '@app/enums/connection.enum';
// import { RoomFailureReason } from '@common/dto/room-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { of, throwError } from 'rxjs';
// import { CharacterBuilderService } from '../character-builder.service';
// import { CharacterCreationService } from '../character-creation.service';
// import { GameSelectionService } from '../game-selection.service';
// import { LobbyFacadeService } from '../lobby-facade.service';
// import { UserRoleService } from '../user-role.service';

// describe('CharacterCreationService', () => {
//     let service: CharacterCreationService;
//     let characterBuilderMock: jasmine.SpyObj<CharacterBuilderService>;
//     let userRoleServiceMock: jasmine.SpyObj<UserRoleService>;
//     let lobbyFacadeMock: jasmine.SpyObj<LobbyFacadeService>;
//     let gameSelectionMock: jasmine.SpyObj<GameSelectionService>;

//     beforeEach(() => {
//         characterBuilderMock = jasmine.createSpyObj('CharacterBuilderService', [
//             'getCharacterCreationParams',
//             'getCurrentCharacter',
//             'resetCharacter',
//             'isCharacterLocked',
//             'isCharacterValid',
//         ]);

//         userRoleServiceMock = jasmine.createSpyObj('UserRoleService', ['isCreator', 'isParticipant']);

//         lobbyFacadeMock = jasmine.createSpyObj('LobbyFacadeService', ['createRoom', 'completeCharacterCreation', 'currentPlayerId', 'roomId'], {
//             roomId: jasmine.createSpy('roomId').and.callFake(() => null),
//         });

//         gameSelectionMock = jasmine.createSpyObj('GameSelectionService', ['getSelectedGameId']);

//         TestBed.configureTestingModule({
//             providers: [
//                 CharacterCreationService,
//                 { provide: CharacterBuilderService, useValue: characterBuilderMock },
//                 { provide: UserRoleService, useValue: userRoleServiceMock },
//                 { provide: LobbyFacadeService, useValue: lobbyFacadeMock },
//                 { provide: GameSelectionService, useValue: gameSelectionMock },
//             ],
//         });

//         service = TestBed.inject(CharacterCreationService);

//         // Set default mock values
//         characterBuilderMock.isCharacterLocked.and.returnValue(false);
//         characterBuilderMock.isCharacterValid.and.returnValue(true);
//         userRoleServiceMock.isCreator.and.returnValue(true);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('computed signals', () => {
//         it('should set isCharacterLocked based on characterBuilderService', () => {
//             characterBuilderMock.isCharacterLocked.and.returnValue(true);
//             expect(service.isCharacterLocked()).toBeTrue();
//         });

//         it('should return false when character is not locked', () => {
//             characterBuilderMock.isCharacterLocked.and.returnValue(false);
//             expect(service.isCharacterLocked()).toBeFalse();
//         });

//         it('should return true when character is valid', () => {
//             characterBuilderMock.isCharacterValid.and.returnValue(true);
//             expect(service.isCharacterValid()).toBeTrue();
//         });

//         it('should return false when character is not valid', () => {
//             characterBuilderMock.isCharacterValid.and.returnValue(false);
//             expect(service.isCharacterValid()).toBeFalse();
//         });

//         it('should return creator role when user is creator', () => {
//             userRoleServiceMock.isCreator.and.returnValue(true);
//             expect(service.userRole()).toBe(UserRole.Creator);
//         });

//         it('should return participant role when user is not creator', () => {
//             userRoleServiceMock.isCreator.and.returnValue(false);
//             expect(service.userRole()).toBe(UserRole.Participant);
//         });

//         it('should return true when character can be created', () => {
//             characterBuilderMock.isCharacterValid.and.returnValue(true);
//             (service as unknown).isAvatarTakenSignal.set(false);
//             (service as unknown).isLoadingSignal.set(false);
//             expect(service.canCreateCharacter()).toBeTrue();
//         });

//         it('should return false when character cannot be created', () => {
//             characterBuilderMock.isCharacterValid.and.returnValue(false);
//             (service as unknown).isAvatarTakenSignal.set(false);
//             (service as unknown).isLoadingSignal.set(false);
//             expect(service.canCreateCharacter()).toBeFalse();
//         });

//         it('should return false when room id is null', () => {
//             (lobbyFacadeMock.roomId as jasmine.Spy).and.returnValue(null);
//             expect(service.hasRoom()).toBeFalse();
//         });

//         it('should return true when room id exists', () => {
//             (lobbyFacadeMock.roomId as jasmine.Spy).and.returnValue('room-123');
//             expect(service.hasRoom()).toBeTrue();
//         });
//     });

//     describe('getter methods', () => {
//         it('should get roomId from lobbyFacade', () => {
//             (lobbyFacadeMock.roomId as jasmine.Spy).and.returnValue('test-room-id');
//             expect(service.roomId()).toBe('test-room-id');
//         });

//         it('should get correct return route for creator', () => {
//             userRoleServiceMock.isCreator.and.returnValue(true);
//             expect(service.getReturnRoute()).toBe(ROUTES.games);
//         });

//         it('should get correct return route for participant', () => {
//             userRoleServiceMock.isCreator.and.returnValue(false);
//             expect(service.getReturnRoute()).toBe(ROUTES.joinSession);
//         });

//         it('should get waiting room route', () => {
//             expect(service.getWaitingRoomRoute()).toBe(ROUTES.waitingRoom);
//         });

//         it('should emit navigation requests', (done) => {
//             const navigationRequest = { route: ROUTES.games };

//             service.getNavigationRequests().subscribe((request) => {
//                 expect(request).toEqual(navigationRequest);
//                 done();
//             });

//             (service as unknown).navigationRequest.next(navigationRequest);
//         });
//     });

//     describe('handleCharacterCreation', () => {
//         it('should throw error if socket ID is missing', () => {
//             lobbyFacadeMock.currentPlayerId.and.returnValue(null);

//             expect(() => service.handleCharacterCreation()).toThrowError('Socket ID is missing');
//         });

//         it('should call createRoomWithCharacter for creator role', () => {
//             lobbyFacadeMock.currentPlayerId.and.returnValue('socket-123');
//             userRoleServiceMock.isCreator.and.returnValue(true);

//             const createRoomSpy = spyOn<unknown>(service, 'createRoomWithCharacter').and.returnValue(of(true));

//             service.handleCharacterCreation().subscribe();

//             expect(createRoomSpy).toHaveBeenCalled();
//         });

//         it('should call completeCharacterCreation for participant role', () => {
//             const mockParams = {
//                 playerId: 'socket-123',
//                 name: 'Test Player',
//                 avatar: Avatar.BluePawn,
//                 attributeModifier: Attribute.Health,
//                 attributes: { [Attribute.Health]: 5, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
//             };

//             lobbyFacadeMock.currentPlayerId.and.returnValue('socket-123');
//             userRoleServiceMock.isCreator.and.returnValue(false);
//             characterBuilderMock.getCharacterCreationParams.and.returnValue(mockParams);
//             lobbyFacadeMock.completeCharacterCreation.and.returnValue(of(void 0));

//             let result: boolean | undefined;
//             service.handleCharacterCreation().subscribe((res) => (result = res));

//             expect(lobbyFacadeMock.completeCharacterCreation).toHaveBeenCalledWith(mockParams);
//             expect(result).toBeTrue();
//         });
//     });

//     describe('createRoomWithCharacter', () => {
//         beforeEach(() => {
//             lobbyFacadeMock.currentPlayerId.and.returnValue('socket-123');
//             gameSelectionMock.getSelectedGameId.and.returnValue('game-123');

//             const mockCharacter = {
//                 name: 'Test Character',
//                 avatar: Avatar.BluePawn,
//                 attributeModifier: Attribute.Health,
//                 attributes: { [Attribute.Health]: 5, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
//             };

//             characterBuilderMock.getCurrentCharacter.and.returnValue(mockCharacter);
//         });

//         it('should call createRoom with correct parameters', () => {
//             lobbyFacadeMock.createRoom.and.returnValue(of(void 0));

//             (service as unknown).createRoomWithCharacter().subscribe();

//             expect(gameSelectionMock.getSelectedGameId).toHaveBeenCalled();
//             expect(characterBuilderMock.getCurrentCharacter).toHaveBeenCalled();
//             expect(lobbyFacadeMock.createRoom).toHaveBeenCalledWith({
//                 gameTemplateId: 'game-123',
//                 participant: {
//                     id: 'socket-123',
//                     name: 'Test Character',
//                     avatar: Avatar.BluePawn,
//                     attributeModifier: Attribute.Health,
//                     attributes: { [Attribute.Health]: 5, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
//                 },
//             });
//         });

//         it('should set sessionLoading to false on success', () => {
//             lobbyFacadeMock.createRoom.and.returnValue(of(void 0));

//             (service as unknown).createRoomWithCharacter().subscribe();

//             expect(service.sessionLoading()).toBeFalse();
//         });

//         it('should handle errors and set error reason', () => {
//             const errorMessage = `Failed to create room: ${RoomFailureReason.RoomFull}`;
//             lobbyFacadeMock.createRoom.and.returnValue(throwError(() => new Error(errorMessage)));

//             (service as unknown).createRoomWithCharacter().subscribe({
//                 error: (error: Error) => {
//                     expect(error.message).toBe(errorMessage);
//                     expect(service.sessionLoading()).toBeFalse();
//                     expect(service.sessionErrorMessage()).toBe(errorMessage);
//                     expect(service.errorReason()).toBe(RoomFailureReason.RoomFull);
//                 },
//             });
//         });

//         it('should throw error if character data is missing', () => {
//             characterBuilderMock.getCurrentCharacter.and.returnValue(null as unknown);

//             expect(() => (service as unknown).createRoomWithCharacter().subscribe()).toThrowError('Character data is missing');
//         });

//         it('should throw error if socket ID is missing', () => {
//             lobbyFacadeMock.currentPlayerId.and.returnValue(null);

//             expect(() => (service as unknown).createRoomWithCharacter().subscribe()).toThrowError('Socket ID is missing');
//         });
//     });

//     describe('completeCharacterCreation', () => {
//         const mockParams = {
//             playerId: 'socket-123',
//             name: 'Test Player',
//             avatar: Avatar.BluePawn,
//             attributeModifier: Attribute.Health,
//             attributes: { [Attribute.Health]: 5, [Attribute.Speed]: 5, [Attribute.Attack]: 5, [Attribute.Defense]: 5 },
//         };

//         it('should call lobbyFacade completeCharacterCreation', () => {
//             lobbyFacadeMock.completeCharacterCreation.and.returnValue(of(void 0));

//             (service as unknown).completeCharacterCreation(mockParams).subscribe();

//             expect(lobbyFacadeMock.completeCharacterCreation).toHaveBeenCalledWith(mockParams);
//             expect(service.sessionLoading()).toBeFalse();
//         });

//         it('should handle errors and set error reason', () => {
//             const errorMessage = `Failed to complete character creation: ${RoomFailureReason.RoomLocked}`;
//             lobbyFacadeMock.completeCharacterCreation.and.returnValue(throwError(() => new Error(errorMessage)));

//             (service as unknown).completeCharacterCreation(mockParams).subscribe({
//                 error: (error: Error) => {
//                     expect(error.message).toBe(errorMessage);
//                     expect(service.sessionLoading()).toBeFalse();
//                     expect(service.sessionErrorMessage()).toBe(errorMessage);
//                     expect(service.errorReason()).toBe(RoomFailureReason.RoomLocked);
//                 },
//             });
//         });
//     });

//     describe('processErrorReason', () => {
//         it('should set RoomFull error reason', () => {
//             (service as unknown).processErrorReason(`Error: ${RoomFailureReason.RoomFull}`);
//             expect(service.errorReason()).toBe(RoomFailureReason.RoomFull);
//         });

//         it('should set RoomLocked error reason', () => {
//             (service as unknown).processErrorReason(`Error: ${RoomFailureReason.RoomLocked}`);
//             expect(service.errorReason()).toBe(RoomFailureReason.RoomLocked);
//         });

//         it('should set null if error reason is not recognized', () => {
//             (service as unknown).processErrorReason('Unknown error');
//             expect(service.errorReason()).toBeNull();
//         });
//     });

//     describe('room error state checks', () => {
//         it('should detect if room is full', () => {
//             (service as unknown).errorReasonSignal.set(RoomFailureReason.RoomFull);
//             expect(service.isRoomFull()).toBeTrue();

//             (service as unknown).errorReasonSignal.set(RoomFailureReason.RoomLocked);
//             expect(service.isRoomFull()).toBeFalse();
//         });

//         it('should detect if room is locked', () => {
//             (service as unknown).errorReasonSignal.set(RoomFailureReason.RoomLocked);
//             expect(service.isRoomLocked()).toBeTrue();

//             (service as unknown).errorReasonSignal.set(RoomFailureReason.RoomFull);
//             expect(service.isRoomLocked()).toBeFalse();
//         });
//     });

//     describe('cleanup and destroy', () => {
//         it('should reset character on cleanup', () => {
//             service.cleanup();

//             expect(characterBuilderMock.resetCharacter).toHaveBeenCalled();
//             expect(service.sessionLoading()).toBeFalse();
//             expect(service.sessionErrorMessage()).toBeNull();
//             expect(service.errorReason()).toBeNull();
//         });

//         it('should complete subjects on destroy', () => {
//             const destroySpy = spyOn<unknown>(service['destroy$'], 'complete');

//             service.ngOnDestroy();

//             expect(destroySpy).toHaveBeenCalled();
//         });
//     });
// });
