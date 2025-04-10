/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { Signal, WritableSignal, computed, provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { Position } from '@app/interfaces/game.interface';
import { Player } from '@app/interfaces/player.interface';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { HoverPathService } from '@app/services/hover-path/hover-path.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GamePlayerPanelComponent } from './game-player-panel.component';

fdescribe('GamePlayerPanelComponent', () => {
    let component: GamePlayerPanelComponent;
    let fixture: ComponentFixture<GamePlayerPanelComponent>;
    let mockGameStateService: jasmine.SpyObj<GameStateService>;
    let mockHoverPathService: jasmine.SpyObj<HoverPathService>;
    let mockMyPlayer: Signal<Player | undefined>;
    let mockCurrentPlayerId: WritableSignal<string | undefined>;
    let mockMyPlayerId: WritableSignal<string | null>;
    let mockPlayerData: WritableSignal<Player | undefined>;
    let mockIsMyTurn: Signal<boolean>;
    let mockMovementCost: WritableSignal<number | null>;

    const TEST_MOVEMENT_COST = 3;
    const DEFAULT_ACTIONS_PER_ROUND = 3;

    beforeEach(async () => {
        // Create mock player data
        mockPlayerData = signal<Player | undefined>({
            id: 'player1',
            name: 'Test Player',
            avatar: Avatar.BlueArcher,
            spawnPoint: { row: 0, col: 0 } as Position,
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 20,
                [Attribute.Defense]: 15,
            },
            maxAttributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 20,
                [Attribute.Defense]: 15,
            },
            position: { row: 0, col: 0 } as Position,
            combatsWon: 0,
            hasAbandoned: false,
            actionsPerRound: DEFAULT_ACTIONS_PER_ROUND,
        });

        mockMyPlayer = mockPlayerData.asReadonly();
        mockCurrentPlayerId = signal<string | undefined>('player1');
        mockMyPlayerId = signal<string | null>('player1');
        mockIsMyTurn = computed(() => {
            const currentId = mockCurrentPlayerId();
            const myId = mockMyPlayerId();
            return currentId !== undefined && currentId === myId;
        });

        mockMovementCost = signal<number | null>(null);

        // Create mock GameStateService
        mockGameStateService = jasmine.createSpyObj('GameStateService', [], {
            myPlayer: mockMyPlayer,
            currentPlayerId: mockCurrentPlayerId.asReadonly(),
            myPlayerId: mockMyPlayerId.asReadonly(),
            isMyTurn: mockIsMyTurn,
        });

        // Create mock HoverPathService
        mockHoverPathService = jasmine.createSpyObj('HoverPathService', ['initialize'], {
            currentPathCost: mockMovementCost.asReadonly(),
        });

        await TestBed.configureTestingModule({
            imports: [GamePlayerPanelComponent],
            providers: [
                { provide: GameStateService, useValue: mockGameStateService },
                { provide: HoverPathService, useValue: mockHoverPathService },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GamePlayerPanelComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should have attributeEnum property', () => {
        expect(component.attributeEnum).toBe(Attribute);
    });

    it('should have gameState property', () => {
        expect(component.gameState).toBe(mockGameStateService);
    });

    it('should have hoverPathService property', () => {
        expect(component.hoverPathService).toBe(mockHoverPathService);
    });

    it('should have myPlayer property', () => {
        expect(component.myPlayer).toBe(mockMyPlayer);
    });

    it('should have isMyTurn property', () => {
        expect(component.isMyTurn()).toBeTrue();
    });

    it('should initialize HoverPathService on ngOnInit', () => {
        expect(mockHoverPathService.initialize).toHaveBeenCalled();
    });

    it('should have movementCost property linked to hoverPathService', () => {
        expect(component.movementCost).toBe(mockHoverPathService.currentPathCost);
    });

    it('should return correct avatar image path', () => {
        const avatar = Avatar.BlueArcher;
        const expectedPath = AVATAR_IMAGES_PATHS[avatar];
        expect(component.getAvatarImagePath(avatar)).toBe(expectedPath);
    });

    it('should handle isMyTurn when it is not my turn', () => {
        // Change current player ID to simulate it's not the player's turn
        mockCurrentPlayerId.set('player2');
        fixture.detectChanges();

        expect(component.isMyTurn()).toBeFalse();
    });

    it('should handle isMyTurn when currentPlayerId is undefined', () => {
        // Set current player ID to undefined
        mockCurrentPlayerId.set(undefined);
        fixture.detectChanges();

        expect(component.isMyTurn()).toBeFalse();
    });

    it('should handle isMyTurn when myPlayerId is null', () => {
        // Set my player ID to null
        mockMyPlayerId.set(null);
        fixture.detectChanges();

        expect(component.isMyTurn()).toBeFalse();
    });

    it('should handle all avatar types in getAvatarImagePath', () => {
        // Test all avatar types
        Object.values(Avatar).forEach((avatar) => {
            const expectedPath = AVATAR_IMAGES_PATHS[avatar];
            expect(component.getAvatarImagePath(avatar)).toBe(expectedPath);
        });
    });

    // Template rendering tests
    it("should display turn indicator when it is player's turn", () => {
        const turnIndicator = fixture.debugElement.query(By.css('.turn-indicator'));
        expect(turnIndicator).toBeTruthy();
        expect(turnIndicator.nativeElement.textContent).toContain("C'est votre tour !");
    });

    it("should not display turn indicator when it is not player's turn", () => {
        // Change current player ID to simulate it's not the player's turn
        mockCurrentPlayerId.set('player2');
        fixture.detectChanges();

        const turnIndicator = fixture.debugElement.query(By.css('.turn-indicator'));
        expect(turnIndicator).toBeNull();
    });

    it('should display player name correctly', () => {
        const playerName = fixture.debugElement.query(By.css('.player-name'));
        expect(playerName.nativeElement.textContent).toContain('Test Player');
    });

    it('should display player avatar with correct image', () => {
        const avatarImg = fixture.debugElement.query(By.css('.player-avatar img'));
        expect(avatarImg.attributes['src']).toBe(AVATAR_IMAGES_PATHS[Avatar.BlueArcher]);
        expect(avatarImg.attributes['alt']).toBe('Test Player');
    });

    it("should add active-turn class to avatar when it is player's turn", () => {
        const avatarDiv = fixture.debugElement.query(By.css('.player-avatar'));
        expect(avatarDiv.nativeElement.classList.contains('active-turn')).toBeTrue();
    });

    it("should not add active-turn class to avatar when it is not player's turn", () => {
        // Change current player ID to simulate it's not the player's turn
        mockCurrentPlayerId.set('player2');
        fixture.detectChanges();

        const avatarDiv = fixture.debugElement.query(By.css('.player-avatar'));
        expect(avatarDiv.nativeElement.classList.contains('active-turn')).toBeFalse();
    });

    it('should display health stats correctly', () => {
        const statContainers = fixture.debugElement.queryAll(By.css('.stat-container'));
        const healthValue = statContainers[0].query(By.css('.stat-value'));
        expect(healthValue.nativeElement.textContent).toContain('100 / 100');
    });

    it('should display speed stats correctly without movement cost', () => {
        const statContainers = fixture.debugElement.queryAll(By.css('.stat-container'));
        const speedValue = statContainers[1].query(By.css('.stat-value'));
        expect(speedValue.nativeElement.textContent).toContain('10 / 10');
        expect(speedValue.nativeElement.textContent).not.toContain('-');
    });

    it('should display speed stats correctly with movement cost', () => {
        // Set movement cost
        mockMovementCost.set(TEST_MOVEMENT_COST);
        fixture.detectChanges();

        const statContainers = fixture.debugElement.queryAll(By.css('.stat-container'));
        const speedValue = statContainers[1].query(By.css('.stat-value'));
        expect(speedValue.nativeElement.textContent).toContain('10');
        expect(speedValue.nativeElement.textContent).toContain(`- ${TEST_MOVEMENT_COST}`);
        expect(speedValue.nativeElement.textContent).toContain('/ 10');

        const costIndicator = speedValue.query(By.css('.cost-indicator'));
        expect(costIndicator).toBeTruthy();
        expect(costIndicator.nativeElement.textContent).toContain(`- ${TEST_MOVEMENT_COST}`);
    });

    it('should display attack stats correctly', () => {
        const statContainers = fixture.debugElement.queryAll(By.css('.stat-container'));
        const attackValue = statContainers[2].query(By.css('.stat-value'));
        expect(attackValue.nativeElement.textContent).toContain('20 / 20');
    });

    it('should display defense stats correctly', () => {
        const statContainers = fixture.debugElement.queryAll(By.css('.stat-container'));
        const defenseValue = statContainers[3].query(By.css('.stat-value'));
        expect(defenseValue.nativeElement.textContent).toContain('15 / 15');
    });

    it('should display actions per round correctly', () => {
        const statContainers = fixture.debugElement.queryAll(By.css('.stat-container'));
        const actionsValue = statContainers[4].query(By.css('.stat-value'));
        expect(actionsValue.nativeElement.textContent).toContain(DEFAULT_ACTIONS_PER_ROUND.toString());
    });

    it('should display combats won correctly', () => {
        const statContainers = fixture.debugElement.queryAll(By.css('.stat-container'));
        const combatsValue = statContainers[5].query(By.css('.stat-value'));
        expect(combatsValue.nativeElement.textContent).toContain('0');
    });

    it('should display loading message when player is undefined', () => {
        // Set player to undefined
        mockPlayerData.set(undefined);
        fixture.detectChanges();

        const loadingMessage = fixture.debugElement.query(By.css('.player-content p'));
        expect(loadingMessage).toBeTruthy();
        expect(loadingMessage.nativeElement.textContent).toContain('Chargement des informations du joueur...');
    });

    it('should react to player data changes', () => {
        // Update player name
        mockPlayerData.update((player) => (player ? { ...player, name: 'Updated Player Name' } : undefined));
        fixture.detectChanges();

        const playerName = fixture.debugElement.query(By.css('.player-name'));
        expect(playerName.nativeElement.textContent).toContain('Updated Player Name');
    });

    it('should react to attribute changes', () => {
        // Update player health
        mockPlayerData.update((player) => {
            if (player) {
                return {
                    ...player,
                    attributes: {
                        ...player.attributes,
                        [Attribute.Health]: 80,
                    },
                };
            }
            return undefined;
        });
        fixture.detectChanges();

        const statContainers = fixture.debugElement.queryAll(By.css('.stat-container'));
        const healthValue = statContainers[0].query(By.css('.stat-value'));
        expect(healthValue.nativeElement.textContent).toContain('80 / 100');
    });
});
*/
