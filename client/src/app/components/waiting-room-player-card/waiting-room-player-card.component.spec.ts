// import { Component } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { PLAYER_LABELS } from '@app/constants/game-ui.constants';
// import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
// import { BasicLobbyParticipant, CompleteLobbyParticipant, LobbyParticipant } from '@app/model/participants';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { WaitingRoomPlayerCardComponent } from './waiting-room-player-card.component';

// // Create a test host component to properly set inputs
// @Component({
//     template: `
//         <app-waiting-room-player-card
//             [playerData]="player"
//             [hostId]="hostId"
//             [isMe]="isMe"
//             [isAdmin]="isAdmin"
//             (removePlayer)="onRemovePlayer($event)"
//         ></app-waiting-room-player-card>
//     `,
//     imports: [WaitingRoomPlayerCardComponent],
//     standalone: true,
// })
// class TestHostComponent {
//     player: LobbyParticipant = {
//         id: 'player1',
//         name: 'Test Player',
//         avatar: Avatar.BlueWarrior,
//         attributeModifier: Attribute.Health,
//         attributes: {
//             [Attribute.Health]: 10,
//             [Attribute.Speed]: 8,
//             [Attribute.Attack]: 12,
//             [Attribute.Defense]: 6,
//         },
//     };
//     hostId: string | null = null;
//     isMe = false;
//     isAdmin = false;

//     // eslint-disable-next-line @typescript-eslint/no-empty-function
//     onRemovePlayer(): void {}
// }

// describe('WaitingRoomPlayerCardComponent', () => {
//     let hostComponent: TestHostComponent;
//     let hostFixture: ComponentFixture<TestHostComponent>;
//     let component: WaitingRoomPlayerCardComponent;

//     // Constants for test values to avoid magic numbers
//     const HEALTH_VALUE = 10;
//     const SPEED_VALUE = 8;
//     const ATTACK_VALUE = 12;
//     const DEFENSE_VALUE = 6;
//     const ATTRIBUTE_COUNT = 4;

//     const mockAttributes: Record<Attribute, number> = {
//         [Attribute.Health]: HEALTH_VALUE,
//         [Attribute.Speed]: SPEED_VALUE,
//         [Attribute.Attack]: ATTACK_VALUE,
//         [Attribute.Defense]: DEFENSE_VALUE,
//     };

//     const mockCompletePlayer: CompleteLobbyParticipant = {
//         id: 'player1',
//         name: 'Test Player',
//         avatar: Avatar.BlueWarrior,
//         attributeModifier: Attribute.Health,
//         attributes: mockAttributes,
//     };

//     const mockBasicPlayer: BasicLobbyParticipant = {
//         id: 'player2',
//     };

//     const mockCompletePlayerWithNullAvatar: CompleteLobbyParticipant = {
//         id: 'player3',
//         name: 'Player No Avatar',
//         avatar: null as unknown as Avatar,
//         attributeModifier: Attribute.Speed,
//         attributes: mockAttributes,
//     };

//     beforeEach(async () => {
//         await TestBed.configureTestingModule({
//             imports: [TestHostComponent],
//         }).compileComponents();

//         hostFixture = TestBed.createComponent(TestHostComponent);
//         hostComponent = hostFixture.componentInstance;
//         hostFixture.detectChanges();

//         component = hostFixture.debugElement.children[0].componentInstance;
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should identify complete participants correctly', () => {
//         expect(component.isComplete()).toBeTrue();

//         hostComponent.player = mockBasicPlayer;
//         hostFixture.detectChanges();

//         expect(component.isComplete()).toBeFalse();
//     });

//     it('should display player name for complete participant', () => {
//         expect(component.playerName()).toBe(mockCompletePlayer.name);
//     });

//     it('should display waiting label for basic participant', () => {
//         hostComponent.player = mockBasicPlayer;
//         hostFixture.detectChanges();

//         expect(component.playerName()).toBe(PLAYER_LABELS.waitingPlayer);
//     });

//     it('should get avatar path for complete participant', () => {
//         expect(component.playerAvatar()).toBe(AVATAR_IMAGES_PATHS[mockCompletePlayer.avatar]);
//     });

//     it('should return null avatar path for basic participant', () => {
//         hostComponent.player = mockBasicPlayer;
//         hostFixture.detectChanges();

//         expect(component.playerAvatar()).toBeNull();
//     });

//     it('should return null avatar path for complete participant with null avatar', () => {
//         hostComponent.player = mockCompletePlayerWithNullAvatar;
//         hostFixture.detectChanges();

//         expect(component.playerAvatar()).toBeNull();
//     });

//     it('should get attribute modifier for complete participant', () => {
//         expect(component.attributeModifier()).toBe(mockCompletePlayer.attributeModifier);
//     });

//     it('should return null attribute modifier for basic participant', () => {
//         hostComponent.player = mockBasicPlayer;
//         hostFixture.detectChanges();

//         expect(component.attributeModifier()).toBeNull();
//     });

//     it('should get attributes for complete participant', () => {
//         expect(component.attributes()).toEqual(mockCompletePlayer.attributes);
//     });

//     it('should return null attributes for basic participant', () => {
//         hostComponent.player = mockBasicPlayer;
//         hostFixture.detectChanges();

//         expect(component.attributes()).toBeNull();
//     });

//     it('should get attribute keys for complete participant', () => {
//         const keys = component.attributeKeys();
//         expect(keys).toContain(Attribute.Health);
//         expect(keys).toContain(Attribute.Speed);
//         expect(keys).toContain(Attribute.Attack);
//         expect(keys).toContain(Attribute.Defense);
//         expect(keys.length).toBe(ATTRIBUTE_COUNT);
//     });

//     it('should return empty array of attribute keys for basic participant', () => {
//         hostComponent.player = mockBasicPlayer;
//         hostFixture.detectChanges();

//         expect(component.attributeKeys()).toEqual([]);
//     });

//     it('should determine if player is host', () => {
//         hostComponent.hostId = 'player1';
//         hostFixture.detectChanges();

//         expect(component.isHost()).toBeTrue();

//         hostComponent.hostId = 'player3';
//         hostFixture.detectChanges();

//         expect(component.isHost()).toBeFalse();
//     });

//     it('should determine if remove button should be shown', () => {
//         // Admin, not me, not host
//         hostComponent.isAdmin = true;
//         hostComponent.isMe = false;
//         hostComponent.hostId = 'player3';
//         hostFixture.detectChanges();

//         expect(component.showRemoveButton()).toBeTrue();

//         // Not admin
//         hostComponent.isAdmin = false;
//         hostFixture.detectChanges();

//         expect(component.showRemoveButton()).toBeFalse();

//         // Is me
//         hostComponent.isAdmin = true;
//         hostComponent.isMe = true;
//         hostFixture.detectChanges();

//         expect(component.showRemoveButton()).toBeFalse();

//         // Is host
//         hostComponent.isAdmin = true;
//         hostComponent.isMe = false;
//         hostComponent.hostId = 'player1';
//         hostFixture.detectChanges();

//         expect(component.showRemoveButton()).toBeFalse();
//     });

//     it('should get attribute value', () => {
//         expect(component.getAttributeValue(Attribute.Health)).toBe(HEALTH_VALUE);
//         expect(component.getAttributeValue(Attribute.Speed)).toBe(SPEED_VALUE);
//         expect(component.getAttributeValue(Attribute.Attack)).toBe(ATTACK_VALUE);
//         expect(component.getAttributeValue(Attribute.Defense)).toBe(DEFENSE_VALUE);
//     });

//     it('should return 0 for attribute value when attributes are null', () => {
//         hostComponent.player = mockBasicPlayer;
//         hostFixture.detectChanges();

//         expect(component.getAttributeValue(Attribute.Health)).toBe(0);
//     });

//     it('should format attribute label', () => {
//         expect(component.getAttributeLabel(Attribute.Health)).toBe('Health');
//         expect(component.getAttributeLabel(Attribute.Speed)).toBe('Speed');
//         expect(component.getAttributeLabel(Attribute.Attack)).toBe('Attack');
//         expect(component.getAttributeLabel(Attribute.Defense)).toBe('Defense');
//         expect(component.getAttributeLabel(null)).toBe('');
//     });

//     it('should emit player id when remove button is clicked', () => {
//         spyOn(component.removePlayer, 'emit');

//         component.onRemovePlayer();

//         expect(component.removePlayer.emit).toHaveBeenCalledWith('player1');
//     });
// });
