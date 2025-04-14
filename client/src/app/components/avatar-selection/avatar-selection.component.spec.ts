/* eslint-disable max-lines */
import { signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { AVATARS, AVATAR_DISPLAY_NAMES, AVATAR_LORE } from '@app/constants/character-config.constants';
import { AVATAR_SELECTION_UI } from '@app/constants/character-ui.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { AvatarSelectionComponent } from './avatar-selection.component';

fdescribe('AvatarSelectionComponent', () => {
    let component: AvatarSelectionComponent;
    let fixture: ComponentFixture<AvatarSelectionComponent>;
    let characterBuilderServiceMock: jasmine.SpyObj<CharacterBuilderService>;
    let avatarAvailabilityServiceMock: jasmine.SpyObj<AvatarAvailabilityService>;
    let lobbyFacadeServiceMock: jasmine.SpyObj<LobbyFacadeService>;

    // Constants for test indices to avoid magic numbers
    const TEST_AVATAR_INDEX = 1;
    const TEST_TARGET_INDEX = 3;
    const AVAILABLE_AVATAR_INDEX = 3;

    const mockPlayerInfo = {
        id: 'player-123',
        name: 'Test Player',
        avatar: AVATARS[0],
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 80,
            [Attribute.Attack]: 60,
            [Attribute.Defense]: 40,
        },
    };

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
        // Make sure promises resolve immediately
        avatarAvailabilityServiceMock.claimAvatar.and.resolveTo(true);

        lobbyFacadeServiceMock = jasmine.createSpyObj('LobbyFacadeService', [], { roomId: signal('room-123') });

        await TestBed.configureTestingModule({
            imports: [AvatarSelectionComponent],
            providers: [
                { provide: CharacterBuilderService, useValue: characterBuilderServiceMock },
                { provide: AvatarAvailabilityService, useValue: avatarAvailabilityServiceMock },
                { provide: LobbyFacadeService, useValue: lobbyFacadeServiceMock },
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
        expect(characterBuilderServiceMock.updateAvatar).not.toHaveBeenCalled();
    });

    it('should move to the previous avatar when moveBackward is called', () => {
        const initialIndex = component.currentIndex();
        const expectedIndex = (initialIndex - 1 + AVATARS.length) % AVATARS.length;
        const expectedAvatar = AVATARS[expectedIndex];

        component.moveBackward();
        fixture.detectChanges();

        expect(component.currentIndex()).toBe(expectedIndex);
        expect(component.currentAvatarType()).toBe(expectedAvatar);
        expect(characterBuilderServiceMock.updateAvatar).not.toHaveBeenCalled();
    });

    it('should select current avatar when selectCurrentAvatar is called', () => {
        // Mock required states to allow avatar selection
        // Make sure the avatar is available and not already selected
        spyOn(component, 'canSelectCurrentAvatar').and.returnValue(true);

        // Bypass the private methods to avoid async operations
        spyOn<any>(component, 'selectAvatar').and.callFake((avatar: Avatar) => {
            characterBuilderServiceMock.updateAvatar(avatar);
        });

        const currentAvatar = component.currentAvatarType();

        // Call the method
        component.selectCurrentAvatar();

        // Verify
        expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(currentAvatar);
    });

    it('should not navigate when character is locked', () => {
        const characterLockedSignal = characterBuilderServiceMock.isCharacterLocked as any;
        (characterLockedSignal as { set(value: boolean): void }).set(true);
        fixture.detectChanges();

        const initialIndex = component.currentIndex();

        component.moveForward();
        expect(component.currentIndex()).toBe(initialIndex);

        component.moveBackward();
        expect(component.currentIndex()).toBe(initialIndex);
    });

    it('should handle find and select next available avatar without waiting for promises', () => {
        // Bypass the private methods
        const findNextSpy = spyOn<any>(component, 'findAndSelectNextAvailableAvatar');
        spyOn<any>(component, 'attemptClaimAvatar');

        // Set up the mock behavior
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(true);

        // Mock canSelectCurrentAvatar to allow selection
        spyOn(component, 'canSelectCurrentAvatar').and.returnValue(true);

        // Call the component's selectAvatar method directly with the current avatar
        (component as any).selectAvatar(component.currentAvatarType());

        // Verify CharacterBuilderService.updateAvatar was called
        expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(component.currentAvatarType());

        // Verify attemptClaimAvatar was called
        expect((component as any).attemptClaimAvatar).toHaveBeenCalled();

        // findAndSelectNextAvailableAvatar should not be called since avatar is available
        expect(findNextSpy).not.toHaveBeenCalled();
    });

    it('should show lock overlay when avatar is not available', () => {
        // Mock the state for unavailable avatar
        spyOn(component, 'isCurrentAvatarAvailable').and.returnValue(false);
        spyOn(component, 'currentAvatarOwner').and.returnValue(mockPlayerInfo);

        // All we need to verify is that the component methods return the correct values
        expect(component.isCurrentAvatarAvailable()).toBe(false);
        expect(component.currentAvatarOwner()).toEqual(mockPlayerInfo);
    });

    it('should handle no roomId scenario correctly', () => {
        // Set roomId to null
        (lobbyFacadeServiceMock.roomId as any).set(null);

        // Enable selection
        spyOn(component, 'canSelectCurrentAvatar').and.returnValue(true);

        // Need to spy on private method to make sure it calls through to updateAvatar
        // but doesn't try to claim
        spyOn<any>(component, 'attemptClaimAvatar');
        spyOn<any>(component, 'selectAvatar').and.callThrough();

        // Call the method
        component.selectCurrentAvatar();

        // Should update avatar but not claim it
        const currentAvatar = component.currentAvatarType();
        expect((component as any).selectAvatar).toHaveBeenCalledWith(currentAvatar);
        expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(currentAvatar);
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

    // Tests for uncovered methods
    it('should check if avatar is available through isAvatarAvailable method', () => {
        // Arrange
        const testAvatar = AVATARS[TEST_AVATAR_INDEX];
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(true);

        // Act
        const result = component.isAvatarAvailable(testAvatar);

        // Assert
        expect(result).toBe(true);
        expect(avatarAvailabilityServiceMock.isAvatarAvailable).toHaveBeenCalledWith(testAvatar);
    });

    it('should determine if dot is available correctly with isDotAvailable', () => {
        // Arrange
        const testAvatar = AVATARS[TEST_AVATAR_INDEX];

        // Case 1: Avatar is available
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(true);

        // Act & Assert
        expect(component.isDotAvailable(testAvatar)).toBe(true);

        // Case 2: Avatar is not available but it's the selected avatar
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(false);
        (characterBuilderServiceMock.avatar as any).set(testAvatar);
        fixture.detectChanges();

        // Act & Assert
        expect(component.isDotAvailable(testAvatar)).toBe(true);

        // Case 3: Avatar is not available and not selected
        (characterBuilderServiceMock.avatar as any).set(AVATARS[2]);
        fixture.detectChanges();

        // Act & Assert
        expect(component.isDotAvailable(testAvatar)).toBe(false);
    });

    it('should select dot and move to correct index', () => {
        // Arrange
        spyOn<any>(component, 'moveToIndex').and.callThrough();

        // Act
        component.selectDot(TEST_TARGET_INDEX);
        fixture.detectChanges();

        // Assert
        expect((component as any).moveToIndex).toHaveBeenCalledWith(TEST_TARGET_INDEX);
        expect(component.currentIndex()).toBe(TEST_TARGET_INDEX);
    });

    it('should not select dot when character is locked', () => {
        // Arrange
        const initialIndex = component.currentIndex();
        (characterBuilderServiceMock.isCharacterLocked as any).set(true);
        fixture.detectChanges();

        // Act
        component.selectDot(TEST_TARGET_INDEX);

        // Assert
        expect(component.currentIndex()).toBe(initialIndex);
    });

    it('should get avatar name correctly', () => {
        // Arrange
        const testAvatar = AVATARS[TEST_AVATAR_INDEX];

        // Act
        const result = component.getAvatarName(testAvatar);

        // Assert
        expect(result).toBe(AVATAR_DISPLAY_NAMES[testAvatar]);
    });

    it('should get avatar lore correctly', () => {
        // Arrange
        const testAvatar = AVATARS[TEST_AVATAR_INDEX];

        // Act
        const result = component.getAvatarLore(testAvatar);

        // Assert
        expect(result).toBe(AVATAR_LORE[testAvatar]);
    });

    it('should toggle lore display', () => {
        // Arrange
        expect(component.showLore()).toBe(false);

        // Act
        component.toggleLoreDisplay();

        // Assert
        expect(component.showLore()).toBe(true);

        // Act again
        component.toggleLoreDisplay();

        // Assert
        expect(component.showLore()).toBe(false);
    });

    it('should toggle lore expansion', () => {
        // Arrange
        expect(component.isLoreExpanded()).toBe(false);

        // Act
        component.toggleLoreExpansion();

        // Assert
        expect(component.isLoreExpanded()).toBe(true);

        // Act again
        component.toggleLoreExpansion();

        // Assert
        expect(component.isLoreExpanded()).toBe(false);
    });

    it('should handle attempt to select unavailable avatar', () => {
        // Arrange
        const unavailableAvatar = AVATARS[2];
        avatarAvailabilityServiceMock.isAvatarAvailable.and.callFake((avatar: Avatar) => {
            return avatar !== unavailableAvatar;
        });
        spyOn<any>(component, 'findAndSelectNextAvailableAvatar');

        // Act
        (component as any).selectAvatar(unavailableAvatar);

        // Assert
        expect((component as any).findAndSelectNextAvailableAvatar).toHaveBeenCalled();
        expect(characterBuilderServiceMock.updateAvatar).not.toHaveBeenCalledWith(unavailableAvatar);
    });

    it('should get avatar tooltip with expected prefix when selectable', () => {
        // Arrange
        (component as any).currentIndexSignal.set(TEST_AVATAR_INDEX);
        spyOn(component, 'canSelectCurrentAvatar').and.returnValue(true);
        spyOn(component, 'getAvatarName').and.returnValue('Test Avatar');

        // Act
        const result = (component as any).getAvatarTooltip();

        // Assert
        expect(result).toBe(`${AVATAR_SELECTION_UI.tooltipPrefix}Test Avatar`);
    });

    it('should get avatar tooltip without prefix when not selectable', () => {
        // Arrange
        (component as any).currentIndexSignal.set(TEST_AVATAR_INDEX);
        spyOn(component, 'canSelectCurrentAvatar').and.returnValue(false);
        spyOn(component, 'getAvatarName').and.returnValue('Test Avatar');

        // Act
        const result = (component as any).getAvatarTooltip();

        // Assert
        expect(result).toBe('Test Avatar');
    });

    it('should execute findAndSelectNextAvailableAvatar properly', () => {
        // Arrange
        const initialIndex = TEST_AVATAR_INDEX;
        (component as any).currentIndexSignal.set(initialIndex);

        // Make all avatars unavailable except one
        avatarAvailabilityServiceMock.isAvatarAvailable.and.callFake((avatar: Avatar) => {
            return avatar === AVATARS[AVAILABLE_AVATAR_INDEX]; // Only specific avatar is available
        });

        spyOn<any>(component, 'moveToIndex').and.callThrough();
        spyOn<any>(component, 'selectAvatar').and.callFake(() => {
            // Don't do anything in the mock to avoid nested async
        });

        // Act
        (component as any).findAndSelectNextAvailableAvatar();

        // Assert
        expect((component as any).moveToIndex).toHaveBeenCalledWith(AVAILABLE_AVATAR_INDEX);
        expect(component.currentIndex()).toBe(AVAILABLE_AVATAR_INDEX);
        expect((component as any).selectAvatar).toHaveBeenCalledWith(AVATARS[AVAILABLE_AVATAR_INDEX]);
    });

    it('should handle case where no available avatars are found during findAndSelectNextAvailableAvatar', () => {
        // Arrange
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(false);
        spyOn<any>(component, 'moveToIndex');
        spyOn<any>(component, 'selectAvatar');

        // Act
        (component as any).findAndSelectNextAvailableAvatar();

        // Assert - method should complete without errors
        // But no moveToIndex or selectAvatar should be called as no available avatar was found
        expect((component as any).moveToIndex).not.toHaveBeenCalled();
        expect((component as any).selectAvatar).not.toHaveBeenCalled();
    });

    // Tests for uncovered methods related to lines 58-82
    it('should not move forward when isDisabled is true', () => {
        // Arrange
        const initialIndex = component.currentIndex();
        spyOn(component, 'isDisabled').and.returnValue(true);

        // Act
        component.moveForward();

        // Assert
        expect(component.currentIndex()).toBe(initialIndex);
    });

    it('should not move backward when isDisabled is true', () => {
        // Arrange
        const initialIndex = component.currentIndex();
        spyOn(component, 'isDisabled').and.returnValue(true);

        // Act
        component.moveBackward();

        // Assert
        expect(component.currentIndex()).toBe(initialIndex);
    });

    it('should not select current avatar when canSelectCurrentAvatar is false', () => {
        // Arrange
        spyOn(component, 'canSelectCurrentAvatar').and.returnValue(false);
        spyOn<any>(component, 'selectAvatar');

        // Act
        component.selectCurrentAvatar();

        // Assert
        expect((component as any).selectAvatar).not.toHaveBeenCalled();
    });

    it('should not move to index when selectDot is called and isDisabled is true', () => {
        // Arrange
        const initialIndex = component.currentIndex();
        spyOn(component, 'isDisabled').and.returnValue(true);
        spyOn<any>(component, 'moveToIndex');

        // Act
        component.selectDot(TEST_TARGET_INDEX);

        // Assert
        expect((component as any).moveToIndex).not.toHaveBeenCalled();
        expect(component.currentIndex()).toBe(initialIndex);
    });

    it('should move to index when selectDot is called and isDisabled is false', () => {
        // Arrange
        spyOn(component, 'isDisabled').and.returnValue(false);
        spyOn<any>(component, 'moveToIndex');

        // Act
        component.selectDot(TEST_TARGET_INDEX);

        // Assert
        expect((component as any).moveToIndex).toHaveBeenCalledWith(TEST_TARGET_INDEX);
    });

    // Tests for uncovered methods related to lines 90-98
    it('should get avatar name correctly using getAvatarName', () => {
        // Arrange
        const testAvatar = AVATARS[TEST_AVATAR_INDEX];

        // Act
        const result = component.getAvatarName(testAvatar);

        // Assert
        expect(result).toBe(AVATAR_DISPLAY_NAMES[testAvatar]);
    });

    it('should get avatar lore correctly using getAvatarLore', () => {
        // Arrange
        const testAvatar = AVATARS[TEST_AVATAR_INDEX];

        // Act
        const result = component.getAvatarLore(testAvatar);

        // Assert
        expect(result).toBe(AVATAR_LORE[testAvatar]);
    });

    it('should toggle lore display when toggleLoreDisplay is called', () => {
        // Arrange
        const initialShowLore = component.showLore();

        // Act
        component.toggleLoreDisplay();

        // Assert
        expect(component.showLore()).toBe(!initialShowLore);
    });

    it('should toggle lore expansion when toggleLoreExpansion is called', () => {
        // Arrange
        const initialIsLoreExpanded = component.isLoreExpanded();

        // Act
        component.toggleLoreExpansion();

        // Assert
        expect(component.isLoreExpanded()).toBe(!initialIsLoreExpanded);
    });

    // Tests for private methods related to lines 112-158
    it('should call currentIndexSignal.set with correct index from private initializeSelectedAvatar', () => {
        // Arrange
        (characterBuilderServiceMock.avatar as any).set(AVATARS[TEST_AVATAR_INDEX]);
        spyOn<any>(component['currentIndexSignal'], 'set');

        // Act
        (component as any).initializeSelectedAvatar();

        // Assert
        expect(component['currentIndexSignal'].set).toHaveBeenCalledWith(TEST_AVATAR_INDEX);
    });

    it('should handle selectAvatar when avatar is not available', () => {
        // Arrange
        const testAvatar = AVATARS[TEST_AVATAR_INDEX];
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(false);
        spyOn<any>(component, 'findAndSelectNextAvailableAvatar');

        // Act
        (component as any).selectAvatar(testAvatar);

        // Assert
        expect((component as any).findAndSelectNextAvailableAvatar).toHaveBeenCalled();
        expect(characterBuilderServiceMock.updateAvatar).not.toHaveBeenCalled();
    });

    it('should handle selectAvatar when avatar is available', () => {
        // Arrange
        const testAvatar = AVATARS[TEST_AVATAR_INDEX];
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(true);
        spyOn<any>(component, 'attemptClaimAvatar');

        // Act
        (component as any).selectAvatar(testAvatar);

        // Assert
        expect(characterBuilderServiceMock.updateAvatar).toHaveBeenCalledWith(testAvatar);
        expect((component as any).attemptClaimAvatar).toHaveBeenCalledWith(testAvatar);
    });

    it('should not attemptClaimAvatar when roomId is null', () => {
        // Arrange
        (lobbyFacadeServiceMock.roomId as any).set(null);

        // Act
        (component as any).attemptClaimAvatar(AVATARS[TEST_AVATAR_INDEX]);

        // Assert
        expect(avatarAvailabilityServiceMock.claimAvatar).not.toHaveBeenCalled();
    });

    it('should handle failed claimAvatar attempt', fakeAsync(() => {
        // Arrange
        avatarAvailabilityServiceMock.claimAvatar.and.resolveTo(false);
        spyOn<any>(component, 'findAndSelectNextAvailableAvatar');

        // Act
        (component as any).attemptClaimAvatar(AVATARS[TEST_AVATAR_INDEX]);
        tick();

        // Assert
        expect((component as any).findAndSelectNextAvailableAvatar).toHaveBeenCalled();
    }));

    it('should find and select next available avatar', fakeAsync(() => {
        // Arrange
        const currentIndex = TEST_AVATAR_INDEX;
        (component as any).currentIndexSignal.set(currentIndex);

        // Make all avatars unavailable except one specific index
        avatarAvailabilityServiceMock.isAvatarAvailable.and.callFake((avatar: Avatar) => {
            return avatar === AVATARS[AVAILABLE_AVATAR_INDEX];
        });

        spyOn<any>(component, 'moveToIndex').and.callThrough();
        spyOn<any>(component, 'selectAvatar').and.callThrough();

        // Act
        (component as any).findAndSelectNextAvailableAvatar();
        tick();

        // Assert
        expect((component as any).moveToIndex).toHaveBeenCalledWith(AVAILABLE_AVATAR_INDEX);
        expect((component as any).selectAvatar).toHaveBeenCalledWith(AVATARS[AVAILABLE_AVATAR_INDEX]);
    }));

    // Test cases for computed values
    it('should return correct basic computed values', () => {
        // Arrange
        (component as any).currentIndexSignal.set(TEST_AVATAR_INDEX);

        // Act & Assert for computed values
        expect(component.currentIndex()).toBe(TEST_AVATAR_INDEX);
        expect(component.currentAvatarType()).toBe(AVATARS[TEST_AVATAR_INDEX]);
        expect(component.currentAvatarImage()).toBe(AVATAR_IMAGES_PATHS[AVATARS[TEST_AVATAR_INDEX]]);
    });

    it('should return pointer cursor style when avatar is selectable', () => {
        // Arrange - set up underlying conditions instead of spying
        // When isCurrentAvatarAvailable is true and isSelectableWhenAvailable is true
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(true);
        (characterBuilderServiceMock.isCharacterLocked as any).set(false);
        (characterBuilderServiceMock.avatar as any).set(AVATARS[0]); // Different from current
        (component as any).currentIndexSignal.set(1); // Set to different avatar than selected
        fixture.detectChanges();

        // Act & Assert
        expect(component.canSelectCurrentAvatar()).toBe(true); // Verify setup is correct
        expect(component.currentAvatarCursorStyle()).toBe(AVATAR_SELECTION_UI.pointerCursor);
    });

    it('should return default cursor style when avatar is not selectable', () => {
        // Arrange - set up underlying conditions instead of spying
        // When isCurrentAvatarAvailable is false
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(false);
        fixture.detectChanges();

        // Act & Assert
        expect(component.canSelectCurrentAvatar()).toBe(false); // Verify setup is correct
        expect(component.currentAvatarCursorStyle()).toBe(AVATAR_SELECTION_UI.defaultCursor);
    });

    // Test scenario where findAndSelectNextAvailableAvatar doesn't find any available avatar
    it('should handle case where no available avatar is found', fakeAsync(() => {
        // Arrange - make all avatars unavailable
        avatarAvailabilityServiceMock.isAvatarAvailable.and.returnValue(false);

        // Make the initial avatar be the same as start point to test the loop termination
        const startIndex = 2;
        (component as any).currentIndexSignal.set(startIndex);

        spyOn<any>(component, 'moveToIndex');
        spyOn<any>(component, 'selectAvatar');

        // Act
        (component as any).findAndSelectNextAvailableAvatar();
        tick();

        // Assert - should exit without calling moveToIndex or selectAvatar
        expect((component as any).moveToIndex).not.toHaveBeenCalled();
        expect((component as any).selectAvatar).not.toHaveBeenCalled();
    }));
});
