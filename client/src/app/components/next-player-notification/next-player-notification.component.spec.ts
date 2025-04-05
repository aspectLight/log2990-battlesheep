// import { signal, WritableSignal } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
// import { NEXT_PLAYER_NOTIFICATION_INTERVAL } from '@app/constants/notification.constants';
// import { Position } from '@app/interfaces/game.interface';
// import { Player } from '@app/interfaces/player.interface';
// import { GameStateService } from '@app/services/game-state.service';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { NextPlayerNotificationComponent } from './next-player-notification.component';

// describe('NextPlayerNotificationComponent', () => {
//     let component: NextPlayerNotificationComponent;
//     let fixture: ComponentFixture<NextPlayerNotificationComponent>;
//     let mockGameStateService: jasmine.SpyObj<GameStateService>;

//     const mockPosition: Position = { row: 0, col: 0 };
//     const mockAttributes: Record<Attribute, number> = {
//         [Attribute.Health]: 10,
//         [Attribute.Speed]: 10,
//         [Attribute.Attack]: 10,
//         [Attribute.Defense]: 10,
//     };

//     const mockPlayer: Player = {
//         id: 'player1',
//         name: 'Player One',
//         avatar: Avatar.BlueWarrior,
//         hasAbandoned: false,
//         spawnPoint: { row: 0, col: 0 } as Position,
//         attributeModifier: Attribute.Health,
//         attributes: {
//             [Attribute.Health]: 100,
//             [Attribute.Speed]: 10,
//             [Attribute.Attack]: 20,
//             [Attribute.Defense]: 15,
//         },
//         maxAttributes: {
//             [Attribute.Health]: 100,
//             [Attribute.Speed]: 10,
//             [Attribute.Attack]: 20,
//             [Attribute.Defense]: 15,
//         },
//         combatsWon: 0,
//         position: { row: 0, col: 0 } as Position,
//         actionsPerRound: 3,
//     };

//     beforeEach(async () => {
//         mockGameStateService = jasmine.createSpyObj('GameStateService', [], {
//             timer: signal(0),
//             nextPlayerId: signal('player1'),
//             myPlayerId: signal('player2'),
//             myPlayer: signal(undefined),
//             otherPlayers: signal([mockPlayer]),
//         });

//         await TestBed.configureTestingModule({
//             imports: [NextPlayerNotificationComponent],
//             providers: [{ provide: GameStateService, useValue: mockGameStateService }],
//         }).compileComponents();

//         fixture = TestBed.createComponent(NextPlayerNotificationComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should show notification when timer is within the notification interval', () => {
//         // Set timer within notification interval
//         (mockGameStateService.timer as unknown as WritableSignal<number>).set(NEXT_PLAYER_NOTIFICATION_INTERVAL.maxValue - 1);
//         fixture.detectChanges();

//         expect(component.showNotification()).toBeTrue();
//     });

//     it('should not show notification when timer is outside the notification interval (above max)', () => {
//         // Set timer above max value
//         (mockGameStateService.timer as unknown as WritableSignal<number>).set(NEXT_PLAYER_NOTIFICATION_INTERVAL.maxValue + 1);
//         fixture.detectChanges();

//         expect(component.showNotification()).toBeFalse();
//     });

//     it('should not show notification when timer is outside the notification interval (below min)', () => {
//         // Set timer below min value
//         (mockGameStateService.timer as unknown as WritableSignal<number>).set(NEXT_PLAYER_NOTIFICATION_INTERVAL.minValue);
//         fixture.detectChanges();

//         expect(component.showNotification()).toBeFalse();
//     });

//     it('should return other player when next player is not current user', () => {
//         // Setup: nextPlayerId is player1, myPlayerId is player2
//         (mockGameStateService.nextPlayerId as unknown as WritableSignal<string>).set('player1');
//         (mockGameStateService.myPlayerId as unknown as WritableSignal<string>).set('player2');
//         (mockGameStateService.otherPlayers as unknown as WritableSignal<Player[]>).set([mockPlayer]);

//         fixture.detectChanges();

//         expect(component.nextPlayer()).toEqual(mockPlayer);
//     });

//     it('should return my player when next player is current user', () => {
//         const myPlayer: Player = {
//             id: 'player2',
//             name: 'Current Player',
//             avatar: Avatar.RedWarrior,
//             hasAbandoned: false,
//             spawnPoint: mockPosition,
//             attributeModifier: Attribute.Speed,
//             attributes: mockAttributes,
//             maxAttributes: mockAttributes,
//             combatsWon: 0,
//             position: mockPosition,
//             actionsPerRound: 3,
//         };

//         // Setup: nextPlayerId is player2, myPlayerId is player2
//         (mockGameStateService.nextPlayerId as unknown as WritableSignal<string>).set('player2');
//         (mockGameStateService.myPlayerId as unknown as WritableSignal<string>).set('player2');
//         (mockGameStateService.myPlayer as unknown as WritableSignal<Player | undefined>).set(myPlayer);

//         fixture.detectChanges();

//         expect(component.nextPlayer()).toEqual(myPlayer);
//     });

//     it('should return null when next player ID is not set', () => {
//         // Setup: nextPlayerId is null
//         (mockGameStateService.nextPlayerId as unknown as WritableSignal<string | null>).set(null);

//         fixture.detectChanges();

//         expect(component.nextPlayer()).toBeNull();
//     });

//     it('should return null when next player is not found in other players', () => {
//         // Setup: nextPlayerId is player3, but no player with that ID exists
//         (mockGameStateService.nextPlayerId as unknown as WritableSignal<string>).set('player3');
//         (mockGameStateService.myPlayerId as unknown as WritableSignal<string>).set('player2');

//         fixture.detectChanges();

//         expect(component.nextPlayer()).toBeNull();
//     });

//     it('should get avatar path for a player', () => {
//         const player: Player = {
//             id: 'player1',
//             name: 'Test Player',
//             avatar: Avatar.BlueWarrior,
//             hasAbandoned: false,
//             spawnPoint: mockPosition,
//             attributeModifier: Attribute.Health,
//             attributes: mockAttributes,
//             maxAttributes: mockAttributes,
//             combatsWon: 0,
//             position: mockPosition,
//             actionsPerRound: 3,
//         };

//         const path = component.getAvatarPath(player);
//         expect(path).toBe(AVATAR_IMAGES_PATHS[Avatar.BlueWarrior]);
//     });

//     it('should return empty string when player is null', () => {
//         const path = component.getAvatarPath(null);
//         expect(path).toBe('');
//     });

//     it('should return empty string when player is undefined', () => {
//         const path = component.getAvatarPath(undefined);
//         expect(path).toBe('');
//     });

//     it('should return empty string when player avatar is not set', () => {
//         const playerWithoutAvatar = {
//             id: 'player1',
//             name: 'Test Player',
//             hasAbandoned: false,
//             spawnPoint: mockPosition,
//             attributeModifier: Attribute.Health,
//             attributes: mockAttributes,
//             maxAttributes: mockAttributes,
//             combatsWon: 0,
//             position: mockPosition,
//             actionsPerRound: 3,
//         } as Player;

//         const path = component.getAvatarPath(playerWithoutAvatar);
//         expect(path).toBe('');
//     });
// });
