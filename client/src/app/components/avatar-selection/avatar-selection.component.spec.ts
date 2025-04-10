/* eslint-disable @typescript-eslint/no-explicit-any */
import { provideZoneChangeDetection, signal, WritableSignal } from '@angular/core';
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
        // Arrange
        const initialIndex = component.currentIndex();
        const expectedIndex = (initialIndex + 1) % AVATARS.length;
        const expectedAvatar = AVATARS[expectedIndex];

        // Act
        component.moveForward();
        fixture.detectChanges();

        // Assert
        expect(component.currentIndex()).toBe(expectedIndex);
        expect(component.currentAvatarType()).toBe(expectedAvatar);
    });

    it('should move to the previous avatar when moveBackward is called', () => {
        // Arrange
        const initialIndex = component.currentIndex();
        const expectedIndex = (initialIndex - 1 + AVATARS.length) % AVATARS.length;
        const expectedAvatar = AVATARS[expectedIndex];

        // Act
        component.moveBackward();
        fixture.detectChanges();

        // Assert
        expect(component.currentIndex()).toBe(expectedIndex);
        expect(component.currentAvatarType()).toBe(expectedAvatar);
    });

    it('should not navigate when character is locked', () => {
        // Arrange
        const characterLockedSignal = characterBuilderServiceMock.isCharacterLocked as unknown as WritableSignal<boolean>;
        characterLockedSignal.set(true);
        fixture.detectChanges();

        const initialIndex = component.currentIndex();

        // Act & Assert - Forward
        component.moveForward();
        expect(component.currentIndex()).toBe(initialIndex);

        // Act & Assert - Backward
        component.moveBackward();
        expect(component.currentIndex()).toBe(initialIndex);
    });

    it('should call selectAvatar when selectCurrentAvatar is called', () => {
        // Arrange
        const selectAvatarSpy = spyOn<any>(component, 'selectAvatar');

        // Act
        component.selectCurrentAvatar();
        fixture.detectChanges();

        // Assert
        expect(selectAvatarSpy).toHaveBeenCalledWith(component.currentAvatarType());
    });

    it('should not call selectAvatar when character is locked', () => {
        // Arrange
        const selectAvatarSpy = spyOn<any>(component, 'selectAvatar');
        const characterLockedSignal = characterBuilderServiceMock.isCharacterLocked as unknown as WritableSignal<boolean>;
        characterLockedSignal.set(true);
        fixture.detectChanges();

        // Act
        component.selectCurrentAvatar();

        // Assert
        expect(selectAvatarSpy).not.toHaveBeenCalled();
    });

    it('should not call selectAvatar when avatar is unavailable', () => {
        // Arrange
        const selectAvatarSpy = spyOn<any>(component, 'selectAvatar');

        // We need to mock the isCurrentAvatarAvailable signal instead of just the service
        spyOn(component, 'isCurrentAvatarAvailable').and.returnValue(false);

        // Act
        component.selectCurrentAvatar();

        // Assert
        expect(selectAvatarSpy).not.toHaveBeenCalled();
    });

    it('should select the avatar index when selectDot is called', () => {
        // Arrange
        const targetIndex = 2;
        const moveToIndexSpy = spyOn<any>(component, 'moveToIndex');

        // Act
        component.selectDot(targetIndex);

        // Assert
        expect(moveToIndexSpy).toHaveBeenCalledWith(targetIndex);
    });

    it('should not select the dot when character is locked', () => {
        // Arrange
        const characterLockedSignal = characterBuilderServiceMock.isCharacterLocked as unknown as WritableSignal<boolean>;
        characterLockedSignal.set(true);
        fixture.detectChanges();

        const moveToIndexSpy = spyOn<any>(component, 'moveToIndex');

        // Act
        component.selectDot(2);

        // Assert
        expect(moveToIndexSpy).not.toHaveBeenCalled();
    });

    it('should return the correct avatar name', () => {
        // Arrange
        const avatar = AVATARS[0];
        const expectedName = component.avatarDisplayNames[avatar];

        // Act & Assert
        expect(component.getAvatarName(avatar)).toBe(expectedName);
    });

    it('should return the correct avatar lore', () => {
        // Arrange
        const avatar = AVATARS[0];
        const expectedLore = component.avatarLore[avatar];

        // Act & Assert
        expect(component.getAvatarLore(avatar)).toBe(expectedLore);
    });

    it('should toggle lore display when toggleLoreDisplay is called', () => {
        // Arrange
        expect(component.showLore()).toBeFalse();

        // Act & Assert - First toggle
        component.toggleLoreDisplay();
        expect(component.showLore()).toBeTrue();

        // Act & Assert - Second toggle
        component.toggleLoreDisplay();
        expect(component.showLore()).toBeFalse();
    });

    it('should toggle lore expansion when toggleLoreExpansion is called', () => {
        // Arrange
        expect(component.isLoreExpanded()).toBeFalse();

        // Act & Assert - First toggle
        component.toggleLoreExpansion();
        expect(component.isLoreExpanded()).toBeTrue();

        // Act & Assert - Second toggle
        component.toggleLoreExpansion();
        expect(component.isLoreExpanded()).toBeFalse();
    });

    it('should correctly select an available avatar', async () => {
        // Arrange
        const avatar = AVATARS[1];
        characterBuilderServiceMock.updateAvatar.calls.reset();

        // Act
        await (component as any).selectAvatar(avatar);

        // Assert
        expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(avatar);
        expect(avatarAvailabilityServiceMock.claimAvatar).toHaveBeenCalledWith('room-123', avatar);
    });

    it('should find next available avatar when selection fails', async () => {
        // Arrange
        avatarAvailabilityServiceMock.claimAvatar.and.resolveTo(false);

        // Mock isAvatarAvailable to return true only for specific avatar
        const availableAvatarIndex = 2;
        const availableAvatar = AVATARS[availableAvatarIndex];

        avatarAvailabilityServiceMock.isAvatarAvailable.and.callFake((avatar: Avatar) => {
            return avatar === availableAvatar;
        });

        const findAndSelectSpy = spyOn<any>(component, 'findAndSelectNextAvailableAvatar').and.callThrough();
        const moveToIndexSpy = spyOn<any>(component, 'moveToIndex').and.callThrough();

        // Act
        await (component as any).selectAvatar(AVATARS[0]);

        // Assert
        expect(findAndSelectSpy).toHaveBeenCalled();
        expect(moveToIndexSpy).toHaveBeenCalledWith(availableAvatarIndex);
        expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(availableAvatar);
    });

    it('should not claim avatar when no roomId is available', async () => {
        // Arrange
        const roomIdSignal = lobbyFacadeServiceMock.roomId as unknown as WritableSignal<string | null>;
        roomIdSignal.set(null);
        fixture.detectChanges();

        const avatar = AVATARS[1];
        avatarAvailabilityServiceMock.claimAvatar.calls.reset();

        // Act
        await (component as any).selectAvatar(avatar);

        // Assert
        expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(avatar);
        expect(avatarAvailabilityServiceMock.claimAvatar).not.toHaveBeenCalled();
    });

    it('should get next index correctly', () => {
        // Arrange
        const initialIndex = component.currentIndex();
        const expectedNextIndex = (initialIndex + 1) % AVATARS.length;

        // Act
        const nextIndex = (component as any).getNextIndex();

        // Assert
        expect(nextIndex).toBe(expectedNextIndex);
    });

    it('should get previous index correctly', () => {
        // Arrange
        const initialIndex = component.currentIndex();
        const expectedPrevIndex = (initialIndex - 1 + AVATARS.length) % AVATARS.length;

        // Act
        const prevIndex = (component as any).getPreviousIndex();

        // Assert
        expect(prevIndex).toBe(expectedPrevIndex);
    });

    it('should initialize with correct avatar index when avatar is selected', () => {
        // Arrange
        const targetAvatarIndex = 3;
        const targetAvatar = AVATARS[targetAvatarIndex];

        // Update the mock
        const avatarSignal = characterBuilderServiceMock.avatar as unknown as WritableSignal<Avatar>;
        avatarSignal.set(targetAvatar);

        // Act - Create a new component to test initialization
        fixture = TestBed.createComponent(AvatarSelectionComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();

        // Assert
        expect(component.currentIndex()).toBe(targetAvatarIndex);
        expect(component.currentAvatarType()).toBe(targetAvatar);
    });

    it('should not find next available avatar when none are available', async () => {
        // Arrange
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(false);

        const moveToIndexSpy = spyOn<any>(component, 'moveToIndex');
        const selectAvatarSpy = spyOn<any>(component, 'selectAvatar');

        // Act
        (component as any).findAndSelectNextAvailableAvatar();

        // Assert
        // If no avatars are available, the method should exit without selecting anything
        expect(moveToIndexSpy).not.toHaveBeenCalled();
        expect(selectAvatarSpy).not.toHaveBeenCalled();
    });

    it('should handle case when selecting unavailable avatar directly', async () => {
        // Arrange
        const unavailableAvatar = AVATARS[1];
        avatarAvailabilityServiceMock.isAvatarAvailable.and.callFake((avatar: Avatar) => {
            return avatar !== unavailableAvatar;
        });

        const findAndSelectSpy = spyOn<any>(component, 'findAndSelectNextAvailableAvatar');

        // Act
        await (component as any).selectAvatar(unavailableAvatar);

        // Assert
        expect(characterBuilderServiceMock.updateAvatar).not.toHaveBeenCalled();
        expect(findAndSelectSpy).toHaveBeenCalled();
    });
});
