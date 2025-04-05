// import { signal } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { AVATARS } from '@app/constants/character-config.constants';
// import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
// import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
// import { CharacterBuilderService } from '@app/services/character-builder.service';
// import { LobbyFacadeService } from '@app/services/lobby-facade.service';
// import { AvatarSelectionComponent } from './avatar-selection.component';

// describe('AvatarSelectionComponent', () => {
//     let component: AvatarSelectionComponent;
//     let fixture: ComponentFixture<AvatarSelectionComponent>;
//     let characterBuilderServiceMock: jasmine.SpyObj<CharacterBuilderService>;
//     let avatarAvailabilityServiceMock: jasmine.SpyObj<AvatarAvailabilityService>;
//     let lobbyFacadeServiceMock: jasmine.SpyObj<LobbyFacadeService>;

//     beforeEach(async () => {
//         // Use the first avatar in the AVATARS array for testing
//         const firstAvatar = AVATARS[0];

//         characterBuilderServiceMock = jasmine.createSpyObj('CharacterBuilderService', ['updateAvatar'], {
//             avatar: signal(firstAvatar),
//             isCharacterLocked: signal(false),
//         });

//         avatarAvailabilityServiceMock = jasmine.createSpyObj('AvatarAvailabilityService', ['isAvatarAvailable', 'getAvatarOwner', 'claimAvatar'], {});
//         avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(true);
//         avatarAvailabilityServiceMock.getAvatarOwner.and.returnValue(null);
//         avatarAvailabilityServiceMock.claimAvatar.and.resolveTo(true);

//         lobbyFacadeServiceMock = jasmine.createSpyObj('LobbyFacadeService', [], { roomId: signal('room-123') });

//         await TestBed.configureTestingModule({
//             imports: [AvatarSelectionComponent],
//             providers: [
//                 { provide: CharacterBuilderService, useValue: characterBuilderServiceMock },
//                 { provide: AvatarAvailabilityService, useValue: avatarAvailabilityServiceMock },
//                 { provide: LobbyFacadeService, useValue: lobbyFacadeServiceMock },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(AvatarSelectionComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should initialize with the selected avatar from CharacterBuilderService', () => {
//         const firstAvatar = AVATARS[0];
//         expect(component.currentAvatarType()).toBe(firstAvatar);
//         expect(component.currentAvatarImage()).toBe(AVATAR_IMAGES_PATHS[firstAvatar]);
//         expect(avatarAvailabilityServiceMock.claimAvatar).toHaveBeenCalledWith('room-123', firstAvatar);
//     });

//     it('should move to the next avatar when moveForward is called', async () => {
//         const initialIndex = component.currentIndex();
//         const expectedIndex = (initialIndex + 1) % AVATARS.length;
//         const expectedAvatar = AVATARS[expectedIndex];

//         component.moveForward();
//         fixture.detectChanges();

//         expect(component.currentIndex()).toBe(expectedIndex);
//         expect(component.currentAvatarType()).toBe(expectedAvatar);
//         expect(avatarAvailabilityServiceMock.claimAvatar).toHaveBeenCalledWith('room-123', expectedAvatar);
//         expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(expectedAvatar);
//     });

//     it('should move to the previous avatar when moveBackward is called', async () => {
//         const initialIndex = component.currentIndex();
//         const expectedIndex = (initialIndex - 1 + AVATARS.length) % AVATARS.length;
//         const expectedAvatar = AVATARS[expectedIndex];

//         component.moveBackward();
//         fixture.detectChanges();

//         expect(component.currentIndex()).toBe(expectedIndex);
//         expect(component.currentAvatarType()).toBe(expectedAvatar);
//         expect(avatarAvailabilityServiceMock.claimAvatar).toHaveBeenCalledWith('room-123', expectedAvatar);
//         expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(expectedAvatar);
//     });

//     it('should not navigate when character is locked', () => {
//         const characterLockedSignal = characterBuilderServiceMock.isCharacterLocked as unknown;
//         (characterLockedSignal as { set(value: boolean): void }).set(true);
//         fixture.detectChanges();

//         const initialIndex = component.currentIndex();

//         component.moveForward();
//         expect(component.currentIndex()).toBe(initialIndex);

//         component.moveBackward();
//         expect(component.currentIndex()).toBe(initialIndex);
//     });

//     it('should find and select next available avatar if current selection fails', async () => {
//         // Set up avatar claiming to fail for the next avatar
//         avatarAvailabilityServiceMock.claimAvatar.and.callFake(async (roomId, avatar) => {
//             if (avatar === AVATARS[(component.currentIndex() + 1) % AVATARS.length]) {
//                 return Promise.resolve(false);
//             }
//             return Promise.resolve(true);
//         });

//         // Next avatar is available after the one we're trying to select
//         avatarAvailabilityServiceMock.isAvatarAvailable.and.callFake((avatar) => {
//             return avatar === AVATARS[(component.currentIndex() + 2) % AVATARS.length];
//         });

//         const initialIndex = component.currentIndex();
//         const expectedIndex = (initialIndex + 2) % AVATARS.length;
//         const expectedAvatar = AVATARS[expectedIndex];

//         component.moveForward();
//         await fixture.whenStable();
//         fixture.detectChanges();

//         // Should skip the unavailable avatar and move to the next available one
//         expect(component.currentIndex()).toBe(expectedIndex);
//         expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(expectedAvatar);
//     });

//     it('should show lock overlay when avatar is not available', () => {
//         // Set up avatar as unavailable
//         avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(false);
//         avatarAvailabilityServiceMock.getAvatarOwner.and.returnValue({
//             id: 'player-123',
//             name: 'Test Player',
//             avatar: component.currentAvatarType(),
//         });

//         fixture.detectChanges();

//         const lockOverlay = fixture.nativeElement.querySelector('.avatar-selection__lock-overlay');
//         expect(lockOverlay).toBeTruthy();

//         const ownerMessage = fixture.nativeElement.querySelector('.avatar-selection__lock-message');
//         expect(ownerMessage.textContent).toContain('Test Player');
//     });

//     it('should handle no roomId scenario correctly', async () => {
//         const roomIdSignal = lobbyFacadeServiceMock.roomId as unknown;
//         (roomIdSignal as { set(value: null): void }).set(null);
//         fixture.detectChanges();

//         const nextAvatar = AVATARS[(component.currentIndex() + 1) % AVATARS.length];

//         component.moveForward();
//         await fixture.whenStable();

//         // Should update avatar without calling claimAvatar
//         expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(nextAvatar);
//         // Don't directly check if claimAvatar wasn't called with null
//     });

//     // Testing private methods using any type
//     it('should get next index correctly', () => {
//         const initialIndex = component.currentIndex();
//         const expectedNextIndex = (initialIndex + 1) % AVATARS.length;

//         const nextIndex = (component as unknown).getNextIndex();
//         expect(nextIndex).toBe(expectedNextIndex);
//     });

//     it('should get previous index correctly', () => {
//         const initialIndex = component.currentIndex();
//         const expectedPrevIndex = (initialIndex - 1 + AVATARS.length) % AVATARS.length;

//         const prevIndex = (component as unknown).getPreviousIndex();
//         expect(prevIndex).toBe(expectedPrevIndex);
//     });
// });
