// import { signal, WritableSignal } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { WaitingRoomPlayerCardComponent } from '@app/components/waiting-room-player-card/waiting-room-player-card.component';
// import { PLAYER_NOTIFICATIONS } from '@app/constants/notification.constants';
// import { CompleteLobbyParticipant } from '@app/model/participants';
// import { LobbyFacadeService } from '@app/services/lobby-facade.service';
// import { NotificationService } from '@app/services/notification.service';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { of, throwError } from 'rxjs';
// import { WaitingRoomPlayerListComponent } from './waiting-room-player-list.component';

// describe('WaitingRoomPlayerListComponent', () => {
//     let component: WaitingRoomPlayerListComponent;
//     let fixture: ComponentFixture<WaitingRoomPlayerListComponent>;
//     let mockLobbyFacade: jasmine.SpyObj<LobbyFacadeService>;
//     let mockNotificationService: jasmine.SpyObj<NotificationService>;

//     const mockPlayers: CompleteLobbyParticipant[] = [
//         {
//             id: 'player1',
//             name: 'Player 1',
//             avatar: Avatar.BlueWarrior,
//             attributeModifier: Attribute.Health,
//             attributes: {
//                 [Attribute.Health]: 10,
//                 [Attribute.Speed]: 10,
//                 [Attribute.Attack]: 10,
//                 [Attribute.Defense]: 10,
//             },
//         },
//         {
//             id: 'player2',
//             name: 'Player 2',
//             avatar: Avatar.RedWarrior,
//             attributeModifier: Attribute.Speed,
//             attributes: {
//                 [Attribute.Health]: 10,
//                 [Attribute.Speed]: 10,
//                 [Attribute.Attack]: 10,
//                 [Attribute.Defense]: 10,
//             },
//         },
//     ];

//     beforeEach(async () => {
//         mockLobbyFacade = jasmine.createSpyObj('LobbyFacadeService', ['kickPlayer'], {
//             players: signal(mockPlayers),
//             isHost: signal(true),
//             currentPlayerId: signal('player1'),
//             hostId: signal('player1'),
//             roomId: signal('room1'),
//         });

//         mockNotificationService = jasmine.createSpyObj('NotificationService', ['showNotification']);

//         await TestBed.configureTestingModule({
//             imports: [WaitingRoomPlayerListComponent, WaitingRoomPlayerCardComponent],
//             providers: [
//                 { provide: LobbyFacadeService, useValue: mockLobbyFacade },
//                 { provide: NotificationService, useValue: mockNotificationService },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(WaitingRoomPlayerListComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should get players from lobby facade', () => {
//         expect(component.players()).toEqual(mockPlayers);
//     });

//     it('should check if current player is the host', () => {
//         expect(component.isHost()).toBeTrue();
//     });

//     it('should check if a player is the current user', () => {
//         expect(component.isMe(mockPlayers[0])).toBeTrue();
//         expect(component.isMe(mockPlayers[1])).toBeFalse();
//     });

//     it('should handle removing a player successfully', async () => {
//         mockLobbyFacade.kickPlayer.and.returnValue(of(void 0));

//         await component.handleRemovePlayer('player2');

//         expect(mockLobbyFacade.kickPlayer).toHaveBeenCalledWith('player2');
//         expect(mockNotificationService.showNotification).toHaveBeenCalledWith(PLAYER_NOTIFICATIONS.playerRemoved('Player 2'));
//     });

//     it('should handle error when removing a player', async () => {
//         mockLobbyFacade.kickPlayer.and.returnValue(throwError(() => new Error('Failed to remove player')));

//         await component.handleRemovePlayer('player2');

//         expect(mockLobbyFacade.kickPlayer).toHaveBeenCalledWith('player2');
//         expect(mockNotificationService.showNotification).toHaveBeenCalledWith(PLAYER_NOTIFICATIONS.removalError('Player 2'));
//     });

//     it('should not attempt to remove player if not host', async () => {
//         (mockLobbyFacade.isHost as unknown as WritableSignal<boolean>).set(false);
//         fixture.detectChanges();

//         await component.handleRemovePlayer('player2');
//         expect(mockLobbyFacade.kickPlayer).not.toHaveBeenCalled();
//         expect(mockNotificationService.showNotification).not.toHaveBeenCalled();
//     });

//     it('should show error notification if roomId is not available', async () => {
//         (mockLobbyFacade.roomId as unknown as WritableSignal<string | null>).set(null);
//         fixture.detectChanges();

//         await component.handleRemovePlayer('player2');
//         expect(mockLobbyFacade.kickPlayer).not.toHaveBeenCalled();
//         expect(mockNotificationService.showNotification).toHaveBeenCalled();
//     });

//     it('should handle player not found when removing', async () => {
//         await component.handleRemovePlayer('nonexistent');

//         expect(mockLobbyFacade.kickPlayer).toHaveBeenCalledWith('nonexistent');
//         // Should use unknown player label for player not found
//         expect(mockNotificationService.showNotification).toHaveBeenCalled();
//     });
// });
