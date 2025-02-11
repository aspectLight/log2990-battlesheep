import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvatarSelectionComponent } from './avatar-selection.component';

describe('AvatarSelectionComponent', () => {
    let component: AvatarSelectionComponent;
    let fixture: ComponentFixture<AvatarSelectionComponent>;

    const mockAvatars: string[] = [
        'assets/shared/avatars/blue-archer.gif',
        'assets/shared/avatars/blue-pawn.gif',
        'assets/shared/avatars/blue-warrior.gif',
    ];

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [AvatarSelectionComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(AvatarSelectionComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize avatars correctly', () => {
        component.ngOnInit();
        fixture.detectChanges();
        expect(component.avatars.length).toBeGreaterThan(0);
    });

    it('should select the first avatar by default', () => {
        component.ngOnInit();
        fixture.detectChanges();
        expect(component.selectedAvatarId).toBe(component.avatars[0]);
    });

    it('should move forward through the avatars', () => {
        component.avatars = mockAvatars;
        component.ngOnInit();
        fixture.detectChanges();

        component.moveForward();
        expect(component.currentIndex).toBe(1);
        expect(component.selectedAvatarId).toBe(mockAvatars[1]);

        component.moveForward();
        expect(component.currentIndex).toBe(2);
        expect(component.selectedAvatarId).toBe(mockAvatars[2]);

        component.moveForward();
        expect(component.currentIndex).toBe(0);
        expect(component.selectedAvatarId).toBe(mockAvatars[0]);
    });

    it('should move backward through the avatars', () => {
        component.avatars = mockAvatars;
        component.ngOnInit();
        fixture.detectChanges();

        component.moveBackward();
        expect(component.currentIndex).toBe(2);
        expect(component.selectedAvatarId).toBe(mockAvatars[2]);

        component.moveBackward();
        expect(component.currentIndex).toBe(1);
        expect(component.selectedAvatarId).toBe(mockAvatars[1]);

        component.moveBackward();
        expect(component.currentIndex).toBe(0);
        expect(component.selectedAvatarId).toBe(mockAvatars[0]);
    });

    it('should emit the selected avatar ID when selecting an avatar', () => {
        spyOn(component.avatarSelected, 'emit');
        component.avatars = mockAvatars;
        component.ngOnInit();
        fixture.detectChanges();

        component.moveForward();
        expect(component.avatarSelected.emit).toHaveBeenCalledWith(mockAvatars[1]);

        component.moveBackward();
        expect(component.avatarSelected.emit).toHaveBeenCalledWith(mockAvatars[0]);
    });

    it('should return the correct current avatar', () => {
        component.avatars = mockAvatars;
        component.ngOnInit();
        fixture.detectChanges();

        expect(component.currentAvatar).toBe(mockAvatars[0]);

        component.moveForward();
        expect(component.currentAvatar).toBe(mockAvatars[1]);

        component.moveBackward();
        expect(component.currentAvatar).toBe(mockAvatars[0]);
    });

    it('should return null if avatars are not available', () => {
        component.avatars = [];
        component.currentIndex = 0;
        expect(component.currentAvatar).toBeNull();

        component.avatars = [mockAvatars[0]];
        component.currentIndex = 0;
        expect(component.currentAvatar).toBe(mockAvatars[0]);
    });

    it('should not move forward or backward if avatars are disabled', () => {
        component.avatars = mockAvatars;
        component.isAvatarDisabled = true;
        component.ngOnInit();
        fixture.detectChanges();

        component.moveForward();
        expect(component.currentIndex).toBe(0);
        expect(component.selectedAvatarId).toBe(mockAvatars[0]);

        component.moveBackward();
        expect(component.currentIndex).toBe(0);
        expect(component.selectedAvatarId).toBe(mockAvatars[0]);
    });

    it('should emit avatar ID only when avatars are enabled', () => {
        spyOn(component.avatarSelected, 'emit');
        component.avatars = mockAvatars;
        component.isAvatarDisabled = true;
        component.ngOnInit();
        fixture.detectChanges();

        component.moveForward();
        expect(component.avatarSelected.emit).not.toHaveBeenCalled();

        component.isAvatarDisabled = false;
        component.moveForward();
        expect(component.avatarSelected.emit).toHaveBeenCalledWith(mockAvatars[1]);
    });
});
