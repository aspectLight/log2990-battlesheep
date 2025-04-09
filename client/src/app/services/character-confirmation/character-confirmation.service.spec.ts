// import { TestBed } from '@angular/core/testing';
// import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
// import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
// import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
// import { Avatar } from '@common/enums/avatar.enum';
// import { CharacterConfirmationService } from './character-confirmation.service';

// describe('CharacterConfirmationService', () => {
//     let service: CharacterConfirmationService;
//     let characterBuilderSpy: jasmine.SpyObj<CharacterBuilderService>;
//     let lobbyFacadeSpy: jasmine.SpyObj<LobbyFacadeService>;
//     let avatarAvailabilitySpy: jasmine.SpyObj<AvatarAvailabilityService>;

//     beforeEach(() => {
//         const characterBuilder = jasmine.createSpyObj('CharacterBuilderService', [
//             'isCharacterLocked',
//             'isCharacterValid',
//             'getCurrentCharacter',
//             'lockCharacter',
//             'getCharacterCreationParams',
//         ]);

//         const lobbyFacade = jasmine.createSpyObj('LobbyFacadeService', ['roomId']);

//         const avatarAvailability = jasmine.createSpyObj('AvatarAvailabilityService', ['claimAvatar']);

//         TestBed.configureTestingModule({
//             providers: [
//                 CharacterConfirmationService,
//                 { provide: CharacterBuilderService, useValue: characterBuilder },
//                 { provide: LobbyFacadeService, useValue: lobbyFacade },
//                 { provide: AvatarAvailabilityService, useValue: avatarAvailability },
//             ],
//         });

//         service = TestBed.inject(CharacterConfirmationService);
//         characterBuilderSpy = TestBed.inject(CharacterBuilderService) as jasmine.SpyObj<CharacterBuilderService>;
//         lobbyFacadeSpy = TestBed.inject(LobbyFacadeService) as jasmine.SpyObj<LobbyFacadeService>;
//         avatarAvailabilitySpy = TestBed.inject(AvatarAvailabilityService) as jasmine.SpyObj<AvatarAvailabilityService>;
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('confirmCharacter', () => {
//         it('should return false when roomId is null', (done) => {
//             lobbyFacadeSpy.roomId.and.returnValue(null);

//             service.confirmCharacter().subscribe((result) => {
//                 expect(result).toBe(false);
//                 expect(service.errorMessage()).toBe('Missing room information');
//                 done();
//             });
//         });

//         it('should return false when avatar is missing', (done) => {
//             lobbyFacadeSpy.roomId.and.returnValue('room-123');
//             characterBuilderSpy.getCurrentCharacter.and.returnValue({ name: 'Test Character', avatar: null });

//             service.confirmCharacter().subscribe((result) => {
//                 expect(result).toBe(false);
//                 expect(service.errorMessage()).toBe('Aucun avatar sélectionné');
//                 done();
//             });
//         });

//         it('should attempt to claim avatar and return true when successful', (done) => {
//             const roomId = 'room-123';
//             const avatar = Avatar.Elf;

//             lobbyFacadeSpy.roomId.and.returnValue(roomId);
//             characterBuilderSpy.getCurrentCharacter.and.returnValue({ name: 'Test Character', avatar });
//             avatarAvailabilitySpy.claimAvatar.and.returnValue(Promise.resolve(true));

//             service.confirmCharacter().subscribe((result) => {
//                 expect(result).toBe(true);
//                 expect(avatarAvailabilitySpy.claimAvatar).toHaveBeenCalledWith(roomId, avatar);
//                 expect(characterBuilderSpy.lockCharacter).toHaveBeenCalled();
//                 expect(service.isCharacterConfirmed()).toBe(true);
//                 done();
//             });
//         });

//         it('should set avatar as taken when claim fails', (done) => {
//             const roomId = 'room-123';
//             const avatar = Avatar.Elf;

//             lobbyFacadeSpy.roomId.and.returnValue(roomId);
//             characterBuilderSpy.getCurrentCharacter.and.returnValue({ name: 'Test Character', avatar });
//             avatarAvailabilitySpy.claimAvatar.and.returnValue(Promise.resolve(false));

//             service.confirmCharacter().subscribe((result) => {
//                 expect(result).toBe(false);
//                 expect(avatarAvailabilitySpy.claimAvatar).toHaveBeenCalledWith(roomId, avatar);
//                 expect(service.isAvatarTaken()).toBe(true);
//                 expect(service.errorMessage()).toContain('Failed to claim');
//                 done();
//             });
//         });

//         it('should handle errors during avatar claim', (done) => {
//             const roomId = 'room-123';
//             const avatar = Avatar.Elf;
//             const errorMessage = 'Network error';

//             lobbyFacadeSpy.roomId.and.returnValue(roomId);
//             characterBuilderSpy.getCurrentCharacter.and.returnValue({ name: 'Test Character', avatar });
//             avatarAvailabilitySpy.claimAvatar.and.returnValue(Promise.reject(new Error(errorMessage)));

//             service.confirmCharacter().subscribe((result) => {
//                 expect(result).toBe(false);
//                 expect(service.errorMessage()).toContain(errorMessage);
//                 done();
//             });
//         });
//     });

//     describe('lockCharacter', () => {
//         it('should lock character and set confirmed flag', () => {
//             service.lockCharacter();

//             expect(characterBuilderSpy.lockCharacter).toHaveBeenCalled();
//             expect(service.isCharacterConfirmed()).toBe(true);
//         });
//     });

//     describe('resetState', () => {
//         it('should reset all state signals', () => {
//             service.resetState();

//             expect(service.errorMessage()).toBeNull();
//             expect(service.isLoading()).toBe(false);
//             expect(service.isAvatarTaken()).toBe(false);
//             expect(service.isCharacterConfirmed()).toBe(false);
//         });
//     });
// });
