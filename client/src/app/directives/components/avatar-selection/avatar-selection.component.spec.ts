import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AVATARS } from '@app/constants/character-config.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { AvatarAvailabilityService } from '@app/services/avatar-availability.service';
import { CharacterBuilderService } from '@app/services/character-builder.service';
import { Avatar } from '@common/enums/avatar.enum';

import { AvatarSelectionComponent } from './avatar-selection.component';

describe('AvatarSelectionComponent', () => {
    let component: AvatarSelectionComponent;
    let fixture: ComponentFixture<AvatarSelectionComponent>;
    let mockCharacterBuilderService: jasmine.SpyObj<CharacterBuilderService>;
    let mockAvatarAvailabilityService: jasmine.SpyObj<AvatarAvailabilityService>;
    
    beforeEach(async () => {
        // Create mock services
        mockCharacterBuilderService = jasmine.createSpyObj('CharacterBuilderService', 
            ['updateAvatar'], 
            {
                avatar: signal(Avatar.BlueWarrior),
                isCharacterLocked: signal(false)
            }
        );
        
        mockAvatarAvailabilityService = jasmine.createSpyObj('AvatarAvailabilityService', 
            ['isAvatarAvailable', 'getAvatarOwner']
        );
        
        // Set default behavior for mocks
        mockAvatarAvailabilityService.isAvatarAvailable.and.returnValue(true);
        mockAvatarAvailabilityService.getAvatarOwner.and.returnValue(null);
        
        await TestBed.configureTestingModule({
            imports: [AvatarSelectionComponent],
            providers: [
                { provide: CharacterBuilderService, useValue: mockCharacterBuilderService },
                { provide: AvatarAvailabilityService, useValue: mockAvatarAvailabilityService }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(AvatarSelectionComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
    
    it('should initialize with the selected avatar from CharacterBuilderService', () => {
        expect(component.currentAvatarType()).toBe(Avatar.BlueWarrior);
        expect(component.currentAvatarImage()).toBe(AVATAR_IMAGES_PATHS[Avatar.BlueWarrior]);
    });
    
    it('should move to the next avatar when moveForward is called', () => {
        const initialIndex = component.currentIndex();
        const expectedNextIndex = (initialIndex + 1) % AVATARS.length;
        const expectedNextAvatar = AVATARS[expectedNextIndex];
        
        component.moveForward();
        fixture.detectChanges();
        
        expect(component.currentIndex()).toBe(expectedNextIndex);
        expect(component.currentAvatarType()).toBe(expectedNextAvatar);
        expect(mockCharacterBuilderService.updateAvatar).toHaveBeenCalledWith(expectedNextAvatar);
    });
    
    it('should move to the previous avatar when moveBackward is called', () => {
        const initialIndex = component.currentIndex();
        const expectedPrevIndex = (initialIndex - 1 + AVATARS.length) % AVATARS.length;
        const expectedPrevAvatar = AVATARS[expectedPrevIndex];
        
        component.moveBackward();
        fixture.detectChanges();
        
        expect(component.currentIndex()).toBe(expectedPrevIndex);
        expect(component.currentAvatarType()).toBe(expectedPrevAvatar);
        expect(mockCharacterBuilderService.updateAvatar).toHaveBeenCalledWith(expectedPrevAvatar);
    });
    
    it('should not update avatar when moving and avatar is not available', () => {
        // First, get the current index
        const initialIndex = component.currentIndex();
        
        // Mock that the next avatar is not available
        mockAvatarAvailabilityService.isAvatarAvailable.and.callFake((avatar) => {
            // Only make the next avatar unavailable
            const nextIndex = (initialIndex + 1) % AVATARS.length;
            return avatar !== AVATARS[nextIndex];
        });
        
        component.moveForward();
        fixture.detectChanges();
        
        // Should still move to next avatar in UI
        const expectedNextIndex = (initialIndex + 1) % AVATARS.length;
        expect(component.currentIndex()).toBe(expectedNextIndex);
        // But should not update the character builder service
        expect(mockCharacterBuilderService.updateAvatar).not.toHaveBeenCalled();
    });
    
    it('should not move when character is locked', () => {
        // Set character as locked
        (mockCharacterBuilderService.isCharacterLocked as any).set(true);
        fixture.detectChanges();
        
        const initialIndex = component.currentIndex();
        
        component.moveForward();
        fixture.detectChanges();
        
        // Index should not change
        expect(component.currentIndex()).toBe(initialIndex);
        expect(mockCharacterBuilderService.updateAvatar).not.toHaveBeenCalled();
        
        component.moveBackward();
        fixture.detectChanges();
        
        // Index should still not change
        expect(component.currentIndex()).toBe(initialIndex);
        expect(mockCharacterBuilderService.updateAvatar).not.toHaveBeenCalled();
    });
    
    it('should check if current avatar is available when available', () => {
        mockAvatarAvailabilityService.isAvatarAvailable.and.returnValue(true);
        expect(component.isCurrentAvatarAvailable()).toBeTrue();
    });
    
    it('should check if current avatar is available when not available', () => {
        // Reset the spy to return false
        mockAvatarAvailabilityService.isAvatarAvailable.calls.reset();
        mockAvatarAvailabilityService.isAvatarAvailable.and.returnValue(false);
        
        // Force a new computation of the computed signal
        fixture = TestBed.createComponent(AvatarSelectionComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
        
        expect(component.isCurrentAvatarAvailable()).toBeFalse();
    });
    
    it('should get the current avatar owner', () => {
        const mockOwner = null;
        mockAvatarAvailabilityService.getAvatarOwner.and.returnValue(mockOwner);
        
        expect(component.currentAvatarOwner()).toBe(mockOwner);
    });
    
    it('should reflect disabled state from CharacterBuilderService', () => {
        expect(component.isDisabled()).toBeFalse();
        
        (mockCharacterBuilderService.isCharacterLocked as any).set(true);
        fixture.detectChanges();
        
        expect(component.isDisabled()).toBeTrue();
    });
});
