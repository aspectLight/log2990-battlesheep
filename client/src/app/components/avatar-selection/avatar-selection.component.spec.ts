// import { ComponentFixture, TestBed } from '@angular/core/testing';

// import { AvatarSelectionService } from '@app/services/avatar-selection.service';
// import { CharacterAvatarDto } from '@common/dto/character-avatar.dto';
// import { of } from 'rxjs';
// import { AvatarSelectionComponent } from './avatar-selection.component';

// describe('AvatarSelectionComponent', () => {
//     let component: AvatarSelectionComponent;
//     let fixture: ComponentFixture<AvatarSelectionComponent>;
//     let avatarServiceMock: jasmine.SpyObj<AvatarSelectionService>;

//     const mockAvatars: CharacterAvatarDto[] = [
//         { id: '1', name: 'Avatar 1', imageUrl: 'url1' },
//         { id: '2', name: 'Avatar 2', imageUrl: 'url2' },
//         { id: '3', name: 'Avatar 3', imageUrl: 'url3' },
//     ];

//     beforeEach(async () => {
//         avatarServiceMock = jasmine.createSpyObj<AvatarSelectionService>('AvatarSelectionService', ['getAvailableAvatars']);
//         avatarServiceMock.getAvailableAvatars.and.returnValue(of(mockAvatars));

//         await TestBed.configureTestingModule({
//             imports: [AvatarSelectionComponent],
//             providers: [{ provide: AvatarSelectionService, useValue: avatarServiceMock }],
//         }).compileComponents();

//         fixture = TestBed.createComponent(AvatarSelectionComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should fetch avatars on initialization', () => {
//         expect(component.avatars).toEqual(mockAvatars);
//         expect(component.selectedAvatarId).toBe(mockAvatars[0].id);
//     });

//     it('should move forward through the avatars', () => {
//         component.moveForward();
//         expect(component.currentIndex).toBe(1);
//         expect(component.selectedAvatarId).toBe(mockAvatars[1].id);

//         component.moveForward();
//         expect(component.currentIndex).toBe(2);
//         expect(component.selectedAvatarId).toBe(mockAvatars[2].id);

//         component.moveForward();
//         expect(component.currentIndex).toBe(0);
//         expect(component.selectedAvatarId).toBe(mockAvatars[0].id);
//     });

//     it('should move backward through the avatars', () => {
//         component.moveBackward();
//         expect(component.currentIndex).toBe(2);
//         expect(component.selectedAvatarId).toBe(mockAvatars[2].id);

//         component.moveBackward();
//         expect(component.currentIndex).toBe(1);
//         expect(component.selectedAvatarId).toBe(mockAvatars[1].id);

//         component.moveBackward();
//         expect(component.currentIndex).toBe(0);
//         expect(component.selectedAvatarId).toBe(mockAvatars[0].id);
//     });

//     it('should emit the selected avatar ID when selecting an avatar', () => {
//         spyOn(component.avatarSelected, 'emit');

//         component.moveForward();
//         expect(component.avatarSelected.emit).toHaveBeenCalledWith(mockAvatars[1].id);

//         component.moveBackward();
//         expect(component.avatarSelected.emit).toHaveBeenCalledWith(mockAvatars[0].id);
//     });

//     it('should return the correct current avatar', () => {
//         expect(component.currentAvatar).toEqual(mockAvatars[0]);

//         component.moveForward();
//         expect(component.currentAvatar).toEqual(mockAvatars[1]);

//         component.moveBackward();
//         expect(component.currentAvatar).toEqual(mockAvatars[0]);
//     });

//     it('should return null if avatars are not available', () => {
//         component.avatars = [];
//         component.currentIndex = 0;

//         expect(component.currentAvatar).toBeNull();

//         component.avatars = [mockAvatars[0]];
//         component.currentIndex = 0;
//         expect(component.currentAvatar).toEqual(mockAvatars[0]);
//     });

//     it('should not move forward or backward if avatars are disabled', () => {
//         component.isAvatarDisabled = true;

//         component.moveForward();
//         expect(component.currentIndex).toBe(0);
//         expect(component.selectedAvatarId).toBe(mockAvatars[0].id);

//         component.moveBackward();
//         expect(component.currentIndex).toBe(0);
//         expect(component.selectedAvatarId).toBe(mockAvatars[0].id);
//     });

//     it('should emit avatar ID only when avatars are enabled', () => {
//         spyOn(component.avatarSelected, 'emit');

//         component.isAvatarDisabled = true;
//         component.moveForward();
//         expect(component.avatarSelected.emit).not.toHaveBeenCalled();

//         component.isAvatarDisabled = false;
//         component.moveForward();
//         expect(component.avatarSelected.emit).toHaveBeenCalledWith(mockAvatars[1].id);
//     });
// });
