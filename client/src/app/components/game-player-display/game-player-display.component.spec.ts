import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { Player } from '@app/interfaces/player/player-state.interface';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GamePlayerDisplayComponent } from './game-player-display.component';

@Component({
    template: `
        <app-game-player-display
            [player]="player"
            [isCurrentPlayer]="isCurrentPlayer"
            [isMyPlayer]="isMyPlayer"
            [isAdmin]="isAdmin"
        ></app-game-player-display>
    `,
    imports: [GamePlayerDisplayComponent],
    standalone: true,
})
class TestHostComponent {
    player: Player = {
        id: 'player1',
        name: 'Player 1',
        avatar: Avatar.BlueWarrior,
        spawnPoint: { row: 0, col: 0 },
        attributeModifier: Attribute.Health,
        attributes: {
            health: 100,
            speed: 10,
            attack: 20,
            defense: 15,
        },
        maxAttributes: {
            health: 100,
            speed: 10,
            attack: 20,
            defense: 15,
        },
        combatsWon: 0,
        hasAbandoned: false,
        position: { row: 0, col: 0 },
        actionsPerRound: 3,
    };
    isCurrentPlayer = false;
    isMyPlayer = false;
    isAdmin = false;
}

fdescribe('GamePlayerDisplayComponent', () => {
    let hostComponent: TestHostComponent;
    let component: GamePlayerDisplayComponent;
    let fixture: ComponentFixture<TestHostComponent>;
    let gamePlayerServiceMock: jasmine.SpyObj<GamePlayerService>;
    let playersSignal: { set: (value: Player[]) => void };

    // Test constants to avoid magic numbers
    const TEST_VALUES = {
        tiedWins: 3,
        highestWins: 5,
        midWins: 2,
        lowWins: 1,
        defaultActionsPerRound: 3,
    } as const;

    // Helper function to create a player with specified combat wins
    const createPlayerWithWins = (id: string, wins: number): Player => ({
        id,
        name: `Player ${id}`,
        avatar: Avatar.BlueWarrior,
        spawnPoint: { row: 0, col: 0 },
        attributeModifier: Attribute.Health,
        attributes: { [Attribute.Health]: 100, [Attribute.Speed]: 10, [Attribute.Attack]: 20, [Attribute.Defense]: 15 },
        maxAttributes: { [Attribute.Health]: 100, [Attribute.Speed]: 10, [Attribute.Attack]: 20, [Attribute.Defense]: 15 },
        combatsWon: wins,
        hasAbandoned: false,
        position: { row: 0, col: 0 },
        actionsPerRound: TEST_VALUES.defaultActionsPerRound,
    });

    beforeEach(async () => {
        // Create players signal we can control in tests
        playersSignal = signal<Player[]>([]);

        // Create mock for GamePlayerService
        gamePlayerServiceMock = jasmine.createSpyObj('GamePlayerService', [], {
            players: playersSignal,
        });

        await TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [{ provide: GamePlayerService, useValue: gamePlayerServiceMock }],
        }).compileComponents();

        fixture = TestBed.createComponent(TestHostComponent);
        hostComponent = fixture.componentInstance;
        component = fixture.debugElement.children[0].componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should receive player input', () => {
        expect(component.player()).toEqual(hostComponent.player);
    });

    it('should receive isCurrentPlayer input with default value', () => {
        expect(component.isCurrentPlayer()).toBeFalse();
    });

    it('should receive isMyPlayer input with default value', () => {
        expect(component.isMyPlayer()).toBeFalse();
    });

    it('should receive isAdmin input with default value', () => {
        expect(component.isAdmin()).toBeFalse();
    });

    it('should update when input values change', () => {
        hostComponent.isCurrentPlayer = true;
        hostComponent.isMyPlayer = true;
        hostComponent.isAdmin = true;
        fixture.detectChanges();

        expect(component.isCurrentPlayer()).toBeTrue();
        expect(component.isMyPlayer()).toBeTrue();
        expect(component.isAdmin()).toBeTrue();
    });

    describe('isThreat computed property', () => {
        it('should return false when there are no players', () => {
            // Set empty players array
            playersSignal.set([]);
            fixture.detectChanges();

            // Check result
            expect(component.isThreat()).toBeFalse();
        });

        it('should return false when all players have 0 combat wins', () => {
            // Create several players with 0 wins
            const players = [createPlayerWithWins('1', 0), createPlayerWithWins('2', 0), hostComponent.player];
            playersSignal.set(players);
            fixture.detectChanges();

            // Check result
            expect(component.isThreat()).toBeFalse();
        });

        it('should return true when player has highest combat wins (tied)', () => {
            // Create current player with wins
            hostComponent.player.combatsWon = TEST_VALUES.tiedWins;

            // Create several players with different wins including a tie
            const players = [
                createPlayerWithWins('1', TEST_VALUES.lowWins),
                createPlayerWithWins('2', TEST_VALUES.tiedWins), // Tied with current player
                hostComponent.player,
            ];
            playersSignal.set(players);
            fixture.detectChanges();

            // Check result - should be true since player is tied for highest
            expect(component.isThreat()).toBeTrue();
        });

        it('should return true when player has highest combat wins (sole leader)', () => {
            // Create current player with wins
            hostComponent.player.combatsWon = TEST_VALUES.highestWins;

            // Create several players with lower wins
            const players = [createPlayerWithWins('1', TEST_VALUES.lowWins), createPlayerWithWins('2', TEST_VALUES.tiedWins), hostComponent.player];
            playersSignal.set(players);
            fixture.detectChanges();

            // Check result - should be true since player has most wins
            expect(component.isThreat()).toBeTrue();
        });

        it('should return false when player does not have highest combat wins', () => {
            // Create current player with some wins
            hostComponent.player.combatsWon = TEST_VALUES.midWins;

            // Create several players including one with more wins
            const players = [
                createPlayerWithWins('1', TEST_VALUES.lowWins),
                createPlayerWithWins('2', TEST_VALUES.highestWins), // More than current player
                hostComponent.player,
            ];
            playersSignal.set(players);
            fixture.detectChanges();

            // Check result
            expect(component.isThreat()).toBeFalse();
        });
    });

    describe('getAvatarStyle method', () => {
        it('should return background image style with correct URL when avatar exists', () => {
            // Player already has avatar set to BlueWarrior
            const expectedImagePath = AVATAR_IMAGES_PATHS[Avatar.BlueWarrior];
            const expectedStyle = { backgroundImage: `url(${expectedImagePath})` };

            // Get result and compare
            const result = component.getAvatarStyle();
            expect(result).toEqual(expectedStyle);
        });

        it('should return empty object when avatar is null', () => {
            // Set player avatar to null
            hostComponent.player = { ...hostComponent.player, avatar: null as any };
            fixture.detectChanges();

            // Get result and compare
            const result = component.getAvatarStyle();
            expect(result).toEqual({});
        });
    });
});
