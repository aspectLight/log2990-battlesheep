import { CommonModule } from '@angular/common';
import { provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';

import { MatIconModule } from '@angular/material/icon';
import { By } from '@angular/platform-browser';
import { GamePlayerDisplayComponent } from '@app/components/game-player-display/game-player-display.component';
import { Player } from '@app/interfaces/player/player-state.interface';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GamePlayerListComponent } from './game-player-list.component';

/* eslint-disable max-lines */
fdescribe('GamePlayerListComponent', () => {
    let component: GamePlayerListComponent;
    let fixture: ComponentFixture<GamePlayerListComponent>;
    let gamePlayerServiceSpy: jasmine.SpyObj<GamePlayerService>;
    let gameStateServiceSpy: jasmine.SpyObj<GameStateService>;

    // Mock player data
    const mockPlayers: Player[] = [
        {
            id: 'player-1',
            name: 'Player 1',
            avatar: Avatar.BluePawn,
            spawnPoint: { row: 0, col: 0 },
            position: { row: 1, col: 1 },
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 15,
                [Attribute.Defense]: 12,
            },
            maxAttributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 15,
                [Attribute.Defense]: 12,
            },
            attributeModifier: Attribute.Health,
            hasAbandoned: false,
            combatsWon: 0,
            actionsPerRound: 2,
        },
        {
            id: 'player-2',
            name: 'Player 2',
            avatar: Avatar.RedPawn,
            spawnPoint: { row: 0, col: 4 },
            position: { row: 0, col: 4 },
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 12,
                [Attribute.Attack]: 13,
                [Attribute.Defense]: 14,
            },
            maxAttributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 12,
                [Attribute.Attack]: 13,
                [Attribute.Defense]: 14,
            },
            attributeModifier: Attribute.Speed,
            hasAbandoned: false,
            combatsWon: 1,
            actionsPerRound: 2,
        },
    ];

    beforeEach(async () => {
        // Create spy objects for dependencies
        gamePlayerServiceSpy = jasmine.createSpyObj('GamePlayerService', ['players'], {
            players: signal<Player[]>([]),
        });

        gameStateServiceSpy = jasmine.createSpyObj('GameStateService', [], {
            currentPlayerId: signal<string | undefined>(undefined),
            myPlayerId: signal<string | null>(null),
            adminId: signal<string | undefined>(undefined),
        });

        await TestBed.configureTestingModule({
            imports: [CommonModule, MatIconModule, GamePlayerListComponent, GamePlayerDisplayComponent],
            providers: [
                provideZoneChangeDetection({ eventCoalescing: false }),
                { provide: GamePlayerService, useValue: gamePlayerServiceSpy },
                { provide: GameStateService, useValue: gameStateServiceSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GamePlayerListComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        fixture.detectChanges();
        expect(component).toBeTruthy();
    });

    describe('signal and component bindings', () => {
        it('should get players from GamePlayerService', () => {
            // Arrange
            gamePlayerServiceSpy.players.set(mockPlayers);

            // Act
            fixture.detectChanges();

            // Assert
            expect(component.players()).toEqual(mockPlayers);
        });

        it('should get currentPlayerId from GameStateService', () => {
            // Arrange
            const currentId = 'player-1';
            (gameStateServiceSpy.currentPlayerId as any).set(currentId);

            // Act
            fixture.detectChanges();

            // Assert
            expect(component.currentPlayerId()).toEqual(currentId);
        });

        it('should get myPlayerId from GameStateService', () => {
            // Arrange
            const myId = 'player-2';
            (gameStateServiceSpy.myPlayerId as any).set(myId);

            // Act
            fixture.detectChanges();

            // Assert
            expect(component.myPlayerId()).toEqual(myId);
        });

        it('should get adminId from GameStateService', () => {
            // Arrange
            const adminId = 'player-1';
            (gameStateServiceSpy.adminId as any).set(adminId);

            // Act
            fixture.detectChanges();

            // Assert
            expect(component.adminId()).toEqual(adminId);
        });
    });

    describe('template rendering', () => {
        it('should display the players header', () => {
            // Act
            fixture.detectChanges();

            // Assert
            const header = fixture.debugElement.query(By.css('.players-header'));
            expect(header).not.toBeNull();
            expect(header.nativeElement.textContent).toContain('Joueurs');
        });

        it('should show player items when players exist', () => {
            // Arrange
            gamePlayerServiceSpy.players.set(mockPlayers);

            // Act
            fixture.detectChanges();

            // Assert
            const playerItems = fixture.debugElement.queryAll(By.css('app-game-player-display'));
            expect(playerItems.length).toBe(2);
        });

        it('should show empty message when no players exist', () => {
            // Arrange
            gamePlayerServiceSpy.players.set([]);

            // Act
            fixture.detectChanges();

            // Assert
            const emptyMessage = fixture.debugElement.query(By.css('.no-players'));
            expect(emptyMessage).not.toBeNull();
            expect(emptyMessage.nativeElement.textContent).toContain('Aucun joueur dans la partie');
        });

        it('should pass correct properties to game-player-display components', () => {
            // Arrange
            gamePlayerServiceSpy.players.set([mockPlayers[0]]);
            (gameStateServiceSpy.currentPlayerId as any).set('player-1');
            (gameStateServiceSpy.myPlayerId as any).set('player-1');
            (gameStateServiceSpy.adminId as any).set('player-1');

            // Act
            fixture.detectChanges();

            // Assert
            const playerDisplayDebug = fixture.debugElement.query(By.css('app-game-player-display'));
            const playerDisplayComponent = playerDisplayDebug.componentInstance;

            // Call the functions to get their values (as they're Signals)
            expect(playerDisplayComponent.player()).toEqual(mockPlayers[0]);
            expect(playerDisplayComponent.isCurrentPlayer()).toBeTrue();
            expect(playerDisplayComponent.isMyPlayer()).toBeTrue();
            expect(playerDisplayComponent.isAdmin()).toBeTrue();
        });
    });

    describe('overflow detection', () => {
        it('should check for overflow after view init', () => {
            // Arrange
            spyOn<any>(component, 'checkForOverflow');

            // Act
            fixture.detectChanges(); // Triggers ngAfterViewInit

            // Assert
            expect((component as any).checkForOverflow).toHaveBeenCalled();
        });

        it('should check for overflow after view checked', () => {
            // Arrange
            fixture.detectChanges();
            spyOn<any>(component, 'checkForOverflow');

            // Act
            fixture.detectChanges(); // Triggers ngAfterViewChecked

            // Assert
            expect((component as any).checkForOverflow).toHaveBeenCalled();
        });

        it('should add overflowing class when content exceeds container height', fakeAsync(() => {
            // Arrange
            fixture.detectChanges();

            // Mock the container element properties for overflow scenario
            const mockElement = {
                nativeElement: {
                    scrollHeight: 200,
                    clientHeight: 100,
                    classList: {
                        toggle: jasmine.createSpy('toggle'),
                    },
                },
            };
            (component as any).playersContainer = mockElement;

            // Act
            (component as any).checkForOverflow();
            tick(0);

            // Assert
            expect(mockElement.nativeElement.classList.toggle).toHaveBeenCalledWith('overflowing', true);
        }));

        it('should not add overflowing class when content fits container', fakeAsync(() => {
            // Arrange
            fixture.detectChanges();

            // Mock the container element properties for non-overflow scenario
            const mockElement = {
                nativeElement: {
                    scrollHeight: 100,
                    clientHeight: 200,
                    classList: {
                        toggle: jasmine.createSpy('toggle'),
                    },
                },
            };
            (component as any).playersContainer = mockElement;

            // Act
            (component as any).checkForOverflow();
            tick(0);

            // Assert
            expect(mockElement.nativeElement.classList.toggle).toHaveBeenCalledWith('overflowing', false);
        }));

        it('should do nothing if playersContainer is not defined', () => {
            // Arrange
            (component as any).playersContainer = undefined;

            // Act & Assert - should not throw
            expect(() => (component as any).checkForOverflow()).not.toThrow();
        });
    });
});
