import { CommonModule } from '@angular/common';
import { provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { MatIconModule } from '@angular/material/icon';
import { By } from '@angular/platform-browser';
import { ATTRIBUTE_CLASSES } from '@app/constants/character-ui.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { Player } from '@app/interfaces/player/player-state.interface';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { HoverPathService } from '@app/services/hover-path/hover-path.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GamePlayerPanelComponent } from './game-player-panel.component';
/* eslint-disable max-lines */
const PATH_COST = 5;
fdescribe('GamePlayerPanelComponent', () => {
    let component: GamePlayerPanelComponent;
    let fixture: ComponentFixture<GamePlayerPanelComponent>;
    let gameStateServiceSpy: jasmine.SpyObj<GameStateService>;
    let hoverPathServiceSpy: jasmine.SpyObj<HoverPathService>;

    // Mock player data
    const mockPlayer: Player = {
        id: 'player1',
        name: 'Test Player',
        avatar: Avatar.BlueArcher,
        spawnPoint: { row: 0, col: 0 },
        position: { row: 0, col: 0 },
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
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 3,
    };

    beforeEach(async () => {
        // Create spy objects for dependencies
        gameStateServiceSpy = jasmine.createSpyObj('GameStateService', [], {
            myPlayer: signal<Player | undefined>(mockPlayer),
        });

        hoverPathServiceSpy = jasmine.createSpyObj('HoverPathService', ['initialize'], {
            currentPathCost: signal<number | null>(null),
        });

        await TestBed.configureTestingModule({
            imports: [CommonModule, MatIconModule, GamePlayerPanelComponent],
            providers: [
                provideZoneChangeDetection({ eventCoalescing: false }),
                { provide: GameStateService, useValue: gameStateServiceSpy },
                { provide: HoverPathService, useValue: hoverPathServiceSpy },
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

    describe('signal bindings', () => {
        it('should get myPlayer from GameStateService', () => {
            // Act
            fixture.detectChanges();

            // Assert
            expect(component.myPlayer()).toEqual(mockPlayer);
        });

        it('should get movementCost from HoverPathService', () => {
            // Arrange
            const pathCost = 5;
            (hoverPathServiceSpy.currentPathCost as any).set(pathCost);

            // Act
            fixture.detectChanges();

            // Assert
            expect(component.movementCost()).toEqual(pathCost);
        });
    });

    describe('helper methods', () => {
        it('should return correct avatar image path', () => {
            // Arrange
            const avatar = Avatar.BlueArcher;

            // Act
            const result = component.getAvatarImagePath(avatar);

            // Assert
            expect(result).toBe(AVATAR_IMAGES_PATHS[avatar]);
        });

        it('should return correct attribute class', () => {
            // Arrange
            const attribute = Attribute.Health;

            // Act
            const result = component.getAttributeClass(attribute);

            // Assert
            expect(result).toBe(ATTRIBUTE_CLASSES[attribute]);
        });
    });

    describe('lifecycle methods', () => {
        it('should initialize HoverPathService in ngOnInit', () => {
            // Arrange - reset spy
            hoverPathServiceSpy.initialize.calls.reset();

            // Act
            component.ngOnInit();

            // Assert
            expect(hoverPathServiceSpy.initialize).toHaveBeenCalledTimes(1);
        });
    });

    describe('template rendering', () => {
        it('should display the panel header', () => {
            // Assert
            const header = fixture.debugElement.query(By.css('.panel-header'));
            expect(header).not.toBeNull();
            expect(header.nativeElement.textContent).toContain('Votre Personnage');
        });

        it('should display player identity when player exists', () => {
            // Assert
            const playerIdentity = fixture.debugElement.query(By.css('.player-identity'));
            expect(playerIdentity).not.toBeNull();

            const playerName = fixture.debugElement.query(By.css('.player-name'));
            expect(playerName.nativeElement.textContent).toContain('Test Player');

            const avatarImg = fixture.debugElement.query(By.css('.player-avatar img'));
            expect(avatarImg.attributes['src']).toBe(AVATAR_IMAGES_PATHS[Avatar.BlueArcher]);
            expect(avatarImg.attributes['alt']).toBe('Test Player');
        });

        it('should display attribute modifier badge with correct class', () => {
            // Assert
            const modifierBadge = fixture.debugElement.query(By.css('.attribute-badge'));
            expect(modifierBadge).not.toBeNull();
            expect(modifierBadge.nativeElement.textContent.trim()).toBe('attack');
            expect(modifierBadge.nativeElement.classList.contains('attribute-badge--attack')).toBeTrue();
        });

        it('should display player stats with correct values', () => {
            // Assert
            const statItems = fixture.debugElement.queryAll(By.css('.stat-item'));

            // Health stat
            const healthLabel = statItems[0].query(By.css('.stat-label'));
            const healthValue = statItems[0].query(By.css('.stat-value'));
            expect(healthLabel.nativeElement.textContent).toBe('Santé');
            expect(healthValue.nativeElement.textContent.trim()).toBe('100 / 100');

            // Speed stat
            const speedLabel = statItems[1].query(By.css('.stat-label'));
            const speedValue = statItems[1].query(By.css('.stat-value'));
            expect(speedLabel.nativeElement.textContent).toBe('Vitesse');
            expect(speedValue.nativeElement.textContent.trim()).toBe('10 / 10');

            // Attack stat
            const attackLabel = statItems[2].query(By.css('.stat-label'));
            const attackValue = statItems[2].query(By.css('.stat-value'));
            expect(attackLabel.nativeElement.textContent).toBe('Attaque');
            expect(attackValue.nativeElement.textContent.trim()).toBe('20 / 20');

            // Defense stat
            const defenseLabel = statItems[3].query(By.css('.stat-label'));
            const defenseValue = statItems[3].query(By.css('.stat-value'));
            expect(defenseLabel.nativeElement.textContent).toBe('Défense');
            expect(defenseValue.nativeElement.textContent.trim()).toBe('15 / 15');
        });

        it('should display secondary stats correctly', () => {
            // Assert
            const secondaryStats = fixture.debugElement.queryAll(By.css('.secondary-stat'));

            // Actions stat
            const actionsLabel = secondaryStats[0].query(By.css('.secondary-label'));
            const actionsValue = secondaryStats[0].query(By.css('.secondary-value'));
            expect(actionsLabel.nativeElement.textContent).toBe('Actions:');
            expect(actionsValue.nativeElement.textContent).toBe('3');

            // Victories stat
            const victoriesLabel = secondaryStats[1].query(By.css('.secondary-label'));
            const victoriesValue = secondaryStats[1].query(By.css('.secondary-value'));
            expect(victoriesLabel.nativeElement.textContent).toBe('Victoires:');
            expect(victoriesValue.nativeElement.textContent).toBe('0');
        });

        it('should display loading message when player is undefined', () => {
            // Arrange
            (gameStateServiceSpy.myPlayer as any).set(undefined);

            // Act
            fixture.detectChanges();

            // Assert
            const loadingMessage = fixture.debugElement.query(By.css('.player-content.loading p'));
            expect(loadingMessage).not.toBeNull();
            expect(loadingMessage.nativeElement.textContent).toContain('Chargement des informations');
        });

        it('should display movement cost indicator when hovering over a path', fakeAsync(() => {
            // Arrange
            (hoverPathServiceSpy.currentPathCost as any).set(PATH_COST);

            // Act
            fixture.detectChanges();
            tick(0);

            // Assert
            const costIndicator = fixture.debugElement.query(By.css('.cost-indicator'));
            expect(costIndicator).not.toBeNull();
            expect(costIndicator.nativeElement.textContent.trim()).toBe('- 5');
        }));

        it('should not display movement cost indicator when not hovering over a path', () => {
            // Arrange
            (hoverPathServiceSpy.currentPathCost as any).set(null);

            // Act
            fixture.detectChanges();

            // Assert
            const costIndicator = fixture.debugElement.query(By.css('.cost-indicator'));
            expect(costIndicator).toBeNull();
        });
    });
});
