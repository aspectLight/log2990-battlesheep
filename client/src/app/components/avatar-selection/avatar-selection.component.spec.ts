/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { provideZoneChangeDetection, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AVATARS } from '@app/constants/character-config.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { Avatar } from '@common/enums/avatar.enum';
import { AvatarSelectionComponent } from './avatar-selection.component';

fdescribe('AvatarSelectionComponent', () => {
    let component: AvatarSelectionComponent;
    let fixture: ComponentFixture<AvatarSelectionComponent>;
    let characterBuilderServiceMock: jasmine.SpyObj<CharacterBuilderService>;
    let avatarAvailabilityServiceMock: jasmine.SpyObj<AvatarAvailabilityService>;
    let lobbyFacadeServiceMock: jasmine.SpyObj<LobbyFacadeService>;

    beforeEach(async () => {
        // Use the first avatar in the AVATARS array for testing
        const firstAvatar = AVATARS[0];

        characterBuilderServiceMock = jasmine.createSpyObj('CharacterBuilderService', ['updateAvatar'], {
            avatar: signal(firstAvatar),
            isCharacterLocked: signal(false),
        });

        avatarAvailabilityServiceMock = jasmine.createSpyObj('AvatarAvailabilityService', ['isAvatarAvailable', 'getAvatarOwner', 'claimAvatar'], {});
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(true);
        avatarAvailabilityServiceMock.getAvatarOwner.and.returnValue(null);
        avatarAvailabilityServiceMock.claimAvatar.and.resolveTo(true);

        lobbyFacadeServiceMock = jasmine.createSpyObj('LobbyFacadeService', [], { roomId: signal('room-123') });

        await TestBed.configureTestingModule({
            imports: [AvatarSelectionComponent],
            providers: [
                { provide: CharacterBuilderService, useValue: characterBuilderServiceMock },
                { provide: AvatarAvailabilityService, useValue: avatarAvailabilityServiceMock },
                { provide: LobbyFacadeService, useValue: lobbyFacadeServiceMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(AvatarSelectionComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize with the selected avatar from CharacterBuilderService', () => {
        const firstAvatar = AVATARS[0];
        expect(component.currentAvatarType()).toBe(firstAvatar);
        expect(component.currentAvatarImage()).toBe(AVATAR_IMAGES_PATHS[firstAvatar]);
    });

    it('should move to the next avatar when moveForward is called', () => {
        const initialIndex = component.currentIndex();
        const expectedIndex = (initialIndex + 1) % AVATARS.length;
        const expectedAvatar = AVATARS[expectedIndex];

        component.moveForward();
        fixture.detectChanges();

        expect(component.currentIndex()).toBe(expectedIndex);
        expect(component.currentAvatarType()).toBe(expectedAvatar);
    });

    it('should move to the previous avatar when moveBackward is called', () => {
        const initialIndex = component.currentIndex();
        const expectedIndex = (initialIndex - 1 + AVATARS.length) % AVATARS.length;
        const expectedAvatar = AVATARS[expectedIndex];

        component.moveBackward();
        fixture.detectChanges();

        expect(component.currentIndex()).toBe(expectedIndex);
        expect(component.currentAvatarType()).toBe(expectedAvatar);
    });

    it('should not navigate when character is locked', () => {
        const characterLockedSignal = characterBuilderServiceMock.isCharacterLocked as unknown as WritableSignal<boolean>;
        characterLockedSignal.set(true);
        fixture.detectChanges();

        const initialIndex = component.currentIndex();

        component.moveForward();
        expect(component.currentIndex()).toBe(initialIndex);

        component.moveBackward();
        expect(component.currentIndex()).toBe(initialIndex);
    });

    it('should call selectAvatar when selectCurrentAvatar is called', () => {
        // Create spy with any type for the private method
        const selectAvatarSpy = spyOn(component as any, 'selectAvatar');

        component.selectCurrentAvatar();
        fixture.detectChanges();

        expect(selectAvatarSpy).toHaveBeenCalledWith(component.currentAvatarType());
    });

    it('should not call selectAvatar when character is locked or avatar unavailable', () => {
        // Create spy with any type for the private method
        const selectAvatarSpy = spyOn(component as any, 'selectAvatar');

        // Test locked character
        const characterLockedSignal = characterBuilderServiceMock.isCharacterLocked as unknown as WritableSignal<boolean>;
        characterLockedSignal.set(true);
        fixture.detectChanges();

        component.selectCurrentAvatar();
        expect(selectAvatarSpy).not.toHaveBeenCalled();

        // Test unavailable avatar
        characterLockedSignal.set(false);
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(false);
        fixture.detectChanges();

        component.selectCurrentAvatar();
        expect(selectAvatarSpy).not.toHaveBeenCalled();
    });

    it('should select the avatar index when selectDot is called', () => {
        const targetIndex = 2;
        const moveToIndexSpy = spyOn(component as any, 'moveToIndex');

        component.selectDot(targetIndex);

        expect(moveToIndexSpy).toHaveBeenCalledWith(targetIndex);
    });

    it('should not select the dot when character is locked', () => {
        const characterLockedSignal = characterBuilderServiceMock.isCharacterLocked as unknown as WritableSignal<boolean>;
        characterLockedSignal.set(true);
        fixture.detectChanges();

        const moveToIndexSpy = spyOn(component as any, 'moveToIndex');

        component.selectDot(2);

        expect(moveToIndexSpy).not.toHaveBeenCalled();
    });

    it('should return the correct avatar name', () => {
        const avatar = AVATARS[0];
        const expectedName = component.avatarDisplayNames[avatar];

        expect(component.getAvatarName(avatar)).toBe(expectedName);
    });

    it('should return the correct avatar lore', () => {
        const avatar = AVATARS[0];
        const expectedLore = component.avatarLore[avatar];

        expect(component.getAvatarLore(avatar)).toBe(expectedLore);
    });

    it('should toggle lore display when toggleLoreDisplay is called', () => {
        expect(component.showLore()).toBeFalse();

        component.toggleLoreDisplay();
        expect(component.showLore()).toBeTrue();

        component.toggleLoreDisplay();
        expect(component.showLore()).toBeFalse();
    });

    it('should toggle lore expansion when toggleLoreExpansion is called', () => {
        expect(component.isLoreExpanded()).toBeFalse();

        component.toggleLoreExpansion();
        expect(component.isLoreExpanded()).toBeTrue();

        component.toggleLoreExpansion();
        expect(component.isLoreExpanded()).toBeFalse();
    });

    it('should correctly select an available avatar', async () => {
        const avatar = AVATARS[1];
        characterBuilderServiceMock.updateAvatar.calls.reset();

        // Direct call to the private method using any casting
        await (component as any).selectAvatar(avatar);

        expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(avatar);
        expect(avatarAvailabilityServiceMock.claimAvatar).toHaveBeenCalledWith('room-123', avatar);
    });

    it('should find next available avatar when selection fails', async () => {
        // Set up avatar claiming to fail
        avatarAvailabilityServiceMock.claimAvatar.and.resolveTo(false);

        // Mock isAvatarAvailable to return true only for specific avatar
        const availableAvatarIndex = 2;
        const availableAvatar = AVATARS[availableAvatarIndex];

        avatarAvailabilityServiceMock.isAvatarAvailable.and.callFake((avatar: Avatar) => {
            return avatar === availableAvatar;
        });

        const findAndSelectSpy = spyOn(component as any, 'findAndSelectNextAvailableAvatar').and.callThrough();
        const moveToIndexSpy = spyOn(component as any, 'moveToIndex').and.callThrough();

        // Direct call to the private method using any casting
        await (component as any).selectAvatar(AVATARS[0]);

        expect(findAndSelectSpy).toHaveBeenCalled();
        expect(moveToIndexSpy).toHaveBeenCalledWith(availableAvatarIndex);
        expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(availableAvatar);
    });

    it('should not claim avatar when no roomId is available', async () => {
        // Set roomId to null
        const roomIdSignal = lobbyFacadeServiceMock.roomId as unknown as WritableSignal<string | null>;
        roomIdSignal.set(null);
        fixture.detectChanges();

        const avatar = AVATARS[1];
        avatarAvailabilityServiceMock.claimAvatar.calls.reset();

        // Direct call to the private method using any casting
        await (component as any).selectAvatar(avatar);

        expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(avatar);
        expect(avatarAvailabilityServiceMock.claimAvatar).not.toHaveBeenCalled();
    });

    // Testing private methods using any type
    it('should get next index correctly', () => {
        const initialIndex = component.currentIndex();
        const expectedNextIndex = (initialIndex + 1) % AVATARS.length;

        const nextIndex = (component as any).getNextIndex();
        expect(nextIndex).toBe(expectedNextIndex);
    });

    it('should get previous index correctly', () => {
        const initialIndex = component.currentIndex();
        const expectedPrevIndex = (initialIndex - 1 + AVATARS.length) % AVATARS.length;

        const prevIndex = (component as any).getPreviousIndex();
        expect(prevIndex).toBe(expectedPrevIndex);
    });

    it('should initialize with correct avatar index when avatar is selected', () => {
        // Reset component to test initialization
        const targetAvatarIndex = 3;
        const targetAvatar = AVATARS[targetAvatarIndex];

        // Update the mock
        const avatarSignal = characterBuilderServiceMock.avatar as unknown as WritableSignal<Avatar>;
        avatarSignal.set(targetAvatar);

        // Create a new component to test initialization
        fixture = TestBed.createComponent(AvatarSelectionComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();

        expect(component.currentIndex()).toBe(targetAvatarIndex);
        expect(component.currentAvatarType()).toBe(targetAvatar);
    });
});
*/
