// import { Signal, WritableSignal, computed, signal } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { By } from '@angular/platform-browser';
// import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
// import { Position } from '@app/interfaces/game.interface';
// import { Player } from '@app/interfaces/player.interface';
// import { GameStateService } from '@app/services/game-state.service';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GamePlayerPanelComponent } from './game-player-panel.component';

// describe('GamePlayerPanelComponent', () => {
//     let component: GamePlayerPanelComponent;
//     let fixture: ComponentFixture<GamePlayerPanelComponent>;
//     let mockGameStateService: jasmine.SpyObj<GameStateService>;
//     let mockMyPlayer: Signal<Player | undefined>;
//     let mockCurrentPlayerId: WritableSignal<string | undefined>;
//     let mockMyPlayerId: WritableSignal<string | null>;
//     let mockPlayerData: WritableSignal<Player | undefined>;
//     let mockIsMyTurn: Signal<boolean>;

//     beforeEach(async () => {
//         // Create mock player data
//         mockPlayerData = signal<Player | undefined>({
//             id: 'player1',
//             name: 'Test Player',
//             avatar: Avatar.BlueArcher,
//             spawnPoint: { row: 0, col: 0 } as Position,
//             attributeModifier: Attribute.Attack,
//             attributes: {
//                 [Attribute.Health]: 100,
//                 [Attribute.Speed]: 10,
//                 [Attribute.Attack]: 20,
//                 [Attribute.Defense]: 15,
//             },
//             maxAttributes: {
//                 [Attribute.Health]: 100,
//                 [Attribute.Speed]: 10,
//                 [Attribute.Attack]: 20,
//                 [Attribute.Defense]: 15,
//             },
//             position: { row: 0, col: 0 } as Position,
//             combatsWon: 0,
//             hasAbandoned: false,
//             actionsPerRound: 3,
//         });

//         mockMyPlayer = mockPlayerData.asReadonly();
//         mockCurrentPlayerId = signal<string | undefined>('player1');
//         mockMyPlayerId = signal<string | null>('player1');
//         mockIsMyTurn = computed(() => {
//             const currentId = mockCurrentPlayerId();
//             const myId = mockMyPlayerId();
//             return currentId !== undefined && currentId === myId;
//         });

//         // Create mock GameStateService
//         mockGameStateService = jasmine.createSpyObj('GameStateService', [], {
//             myPlayer: mockMyPlayer,
//             currentPlayerId: mockCurrentPlayerId.asReadonly(),
//             myPlayerId: mockMyPlayerId.asReadonly(),
//             isMyTurn: mockIsMyTurn,
//         });

//         await TestBed.configureTestingModule({
//             imports: [GamePlayerPanelComponent],
//             providers: [{ provide: GameStateService, useValue: mockGameStateService }],
//         }).compileComponents();

//         fixture = TestBed.createComponent(GamePlayerPanelComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should have attributeEnum property', () => {
//         expect(component.attributeEnum).toBe(Attribute);
//     });

//     it('should have gameState property', () => {
//         expect(component.gameState).toBe(mockGameStateService);
//     });

//     it('should have myPlayer property', () => {
//         expect(component.myPlayer).toBe(mockMyPlayer);
//     });

//     it('should have isMyTurn property', () => {
//         expect(component.isMyTurn()).toBeTrue();
//     });

//     it('should return correct avatar image path', () => {
//         const avatar = Avatar.BlueArcher;
//         const expectedPath = AVATAR_IMAGES_PATHS[avatar];
//         expect(component.getAvatarImagePath(avatar)).toBe(expectedPath);
//     });

//     it('should handle isMyTurn when it is not my turn', () => {
//         // Change current player ID to simulate it's not the player's turn
//         mockCurrentPlayerId.set('player2');
//         fixture.detectChanges();

//         expect(component.isMyTurn()).toBeFalse();
//     });

//     it('should handle isMyTurn when currentPlayerId is undefined', () => {
//         // Set current player ID to undefined
//         mockCurrentPlayerId.set(undefined);
//         fixture.detectChanges();

//         expect(component.isMyTurn()).toBeFalse();
//     });

//     it('should handle isMyTurn when myPlayerId is null', () => {
//         // Set my player ID to null
//         mockMyPlayerId.set(null);
//         fixture.detectChanges();

//         expect(component.isMyTurn()).toBeFalse();
//     });

//     it('should handle all avatar types in getAvatarImagePath', () => {
//         // Test all avatar types
//         Object.values(Avatar).forEach((avatar) => {
//             const expectedPath = AVATAR_IMAGES_PATHS[avatar];
//             expect(component.getAvatarImagePath(avatar)).toBe(expectedPath);
//         });
//     });

//     // Template rendering tests
//     it("should display turn indicator when it is player's turn", () => {
//         const turnIndicator = fixture.debugElement.query(By.css('.turn-indicator'));
//         expect(turnIndicator).toBeTruthy();
//         expect(turnIndicator.nativeElement.textContent).toContain("C'est votre tour !");
//     });

//     it("should not display turn indicator when it is not player's turn", () => {
//         // Change current player ID to simulate it's not the player's turn
//         mockCurrentPlayerId.set('player2');
//         fixture.detectChanges();

//         const turnIndicator = fixture.debugElement.query(By.css('.turn-indicator'));
//         expect(turnIndicator).toBeNull();
//     });

//     it('should display player name correctly', () => {
//         const playerName = fixture.debugElement.query(By.css('.player-name'));
//         expect(playerName.nativeElement.textContent).toContain('Test Player');
//     });

//     it('should display player avatar with correct image', () => {
//         const avatarImg = fixture.debugElement.query(By.css('.player-avatar img'));
//         expect(avatarImg.attributes['src']).toBe(AVATAR_IMAGES_PATHS[Avatar.BlueArcher]);
//         expect(avatarImg.attributes['alt']).toBe('Test Player');
//     });

//     it("should add active-turn class to avatar when it is player's turn", () => {
//         // Check if the avatar div has the active-turn class by checking the DOM directly
//         const avatarDiv = fixture.nativeElement.querySelector('.player-avatar');
//         expect(avatarDiv.classList.contains('active-turn')).toBeTrue();
//     });

//     it("should not add active-turn class to avatar when it is not player's turn", () => {
//         // Change current player ID to simulate it's not the player's turn
//         mockCurrentPlayerId.set('player2');
//         fixture.detectChanges();

//         // Check if the avatar div has the active-turn class by checking the DOM directly
//         const avatarDiv = fixture.nativeElement.querySelector('.player-avatar');
//         expect(avatarDiv.classList.contains('active-turn')).toBeFalse();
//     });

//     it('should display player stats correctly', () => {
//         const statContainers = fixture.debugElement.queryAll(By.css('.stat-container'));

//         // Health stat
//         const healthValue = statContainers[0].query(By.css('.stat-value'));
//         expect(healthValue.nativeElement.textContent).toContain('100 / 100');

//         // Speed stat
//         const speedValue = statContainers[1].query(By.css('.stat-value'));
//         expect(speedValue.nativeElement.textContent).toContain('10 / 10');

//         // Attack stat
//         const attackValue = statContainers[2].query(By.css('.stat-value'));
//         expect(attackValue.nativeElement.textContent).toContain('20 / 20');

//         // Defense stat
//         const defenseValue = statContainers[3].query(By.css('.stat-value'));
//         expect(defenseValue.nativeElement.textContent).toContain('15 / 15');

//         // Movement points
//         const movementValue = statContainers[4].query(By.css('.stat-value'));
//         expect(movementValue.nativeElement.textContent).toContain('3');

//         // Actions per round
//         const actionsValue = statContainers[5].query(By.css('.stat-value'));
//         expect(actionsValue.nativeElement.textContent).toContain('3');

//         // Combats won
//         const combatsValue = statContainers[6].query(By.css('.stat-value'));
//         expect(combatsValue.nativeElement.textContent).toContain('0');

//         // Position
//         const positionValue = statContainers[7].query(By.css('.stat-value'));
//         expect(positionValue.nativeElement.textContent).toContain('0');
//     });

//     it('should display loading message when player is undefined', () => {
//         // Set player to undefined
//         mockPlayerData.set(undefined);
//         fixture.detectChanges();

//         const loadingMessage = fixture.debugElement.query(By.css('.player-content p'));
//         expect(loadingMessage.nativeElement.textContent).toContain('Chargement des informations du joueur...');
//     });
// });
