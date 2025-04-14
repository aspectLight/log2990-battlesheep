/* eslint-disable max-lines */
import { Component, signal, Signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GAME_SIZE_MAP } from '@app/constants/game-size.constants';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { GameSize } from '@common/enums/game-size.enum';
import { GameInfoPanelComponent } from './game-info-panel.component';

/**
 * Mock panel component for testing
 */
@Component({
    selector: 'app-panel',
    template: '<div></div>',
    standalone: true,
})
class MockPanelComponent {}

// Define the player interface to match what's used in the service
interface Player {
    id: string;
    name: string;
}

// Create a type for our mock service with the signals we need
type GameStateServiceMock = jasmine.SpyObj<GameStateService> & {
    currentPlayerId: Signal<string | undefined>;
    gameSize: Signal<GameSize | undefined>;
    playerCount: Signal<number | undefined>;
    players: Signal<Player[] | undefined>;
    currentPlayerName: Signal<string>;
};

fdescribe('GameInfoPanelComponent', () => {
    let component: GameInfoPanelComponent;
    let fixture: ComponentFixture<GameInfoPanelComponent>;
    let mockGameStateService: GameStateServiceMock;
    let originalGameSizeMap: typeof GAME_SIZE_MAP;

    beforeEach(() => {
        // Save original GAME_SIZE_MAP to restore it later
        originalGameSizeMap = { ...GAME_SIZE_MAP };

        // Arrange - Create mock with signals
        mockGameStateService = jasmine.createSpyObj('GameStateService', ['currentPlayerName'], {
            currentPlayerId: signal('player1'),
            gameSize: signal(GameSize.Medium),
            playerCount: signal(2),
            players: signal<Player[]>([
                { id: 'player1', name: 'Player 1' },
                { id: 'player2', name: 'Player 2' },
            ]),
            currentPlayerName: signal('Player 1'),
        }) as GameStateServiceMock;

        // Configure testing module
        TestBed.configureTestingModule({
            imports: [GameInfoPanelComponent, MockPanelComponent],
            providers: [{ provide: GameStateService, useValue: mockGameStateService }],
        });

        // Defer fixture creation to individual tests or describe blocks
    });

    afterEach(() => {
        // Restore original GAME_SIZE_MAP after each test
        Object.keys(GAME_SIZE_MAP).forEach((key) => {
            delete (GAME_SIZE_MAP as any)[key];
        });
        Object.keys(originalGameSizeMap).forEach((key) => {
            (GAME_SIZE_MAP as any)[key] = originalGameSizeMap[key as keyof typeof originalGameSizeMap];
        });
        // Destroy the fixture if it was created
        if (fixture) {
            fixture.destroy();
        }
    });

    it('should create', () => {
        fixture = TestBed.createComponent(GameInfoPanelComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
        // Assert - Component should be created successfully
        expect(component).toBeTruthy();
    });

    describe('hasGameInfo', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(GameInfoPanelComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should return true when currentPlayerId is defined', () => {
            // Arrange - Already set up in beforeEach with player1
            // Act & Assert - Check if hasGameInfo returns true with defined playerId
            expect(component.hasGameInfo()).toBeTrue();
        });

        it('should return false when currentPlayerId is null', () => {
            // Arrange - Set currentPlayerId to null
            (mockGameStateService.currentPlayerId as any).set(null);
            fixture.detectChanges(); // Rerun computed property

            // Act & Assert - Check if hasGameInfo returns false with null playerId
            expect(component.hasGameInfo()).toBeFalse();
        });

        it('should return false when currentPlayerId is undefined', () => {
            // Arrange - Set currentPlayerId to undefined
            (mockGameStateService.currentPlayerId as any).set(undefined);
            fixture.detectChanges(); // Rerun computed property

            // Act & Assert - Check if hasGameInfo returns false with undefined playerId
            expect(component.hasGameInfo()).toBeFalse();
        });
    });

    describe('gameSize', () => {
        beforeEach(() => {
            // Don't create fixture here, handled in specific tests for gameSize
        });

        it('should return formatted size for Medium', () => {
            fixture = TestBed.createComponent(GameInfoPanelComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
            // Arrange - Set in beforeEach (Medium)
            const expectedSize = `${GAME_SIZE_MAP[GameSize.Medium]} × ${GAME_SIZE_MAP[GameSize.Medium]}`;

            // Act & Assert - Check if gameSize returns the formatted size
            expect(component.gameSize()).toBe(expectedSize);
        });

        it('should return formatted size for Small', () => {
            fixture = TestBed.createComponent(GameInfoPanelComponent);
            component = fixture.componentInstance;
            // Arrange - Change game size to Small
            (mockGameStateService.gameSize as any).set(GameSize.Small);
            fixture.detectChanges(); // Rerun computed property
            const expectedSize = `${GAME_SIZE_MAP[GameSize.Small]} × ${GAME_SIZE_MAP[GameSize.Small]}`;

            // Act & Assert - Check if gameSize returns the formatted size
            expect(component.gameSize()).toBe(expectedSize);
        });

        it('should return a dash when gameSize is undefined', () => {
            fixture = TestBed.createComponent(GameInfoPanelComponent);
            component = fixture.componentInstance;
            // Arrange - Set gameSize to undefined
            (mockGameStateService.gameSize as any).set(undefined);
            fixture.detectChanges(); // Rerun computed property

            // Act & Assert - Check if gameSize returns a dash for undefined
            expect(component.gameSize()).toBe('—');
        });

        it('should return the raw size when not found in GAME_SIZE_MAP', () => {
            fixture = TestBed.createComponent(GameInfoPanelComponent);
            component = fixture.componentInstance;
            // Arrange - Set gameSize to an unknown value
            const unknownSize = 'Unknown' as GameSize;
            (mockGameStateService.gameSize as any).set(unknownSize);
            fixture.detectChanges(); // Rerun computed property

            // Act & Assert - Check if gameSize returns the raw value
            expect(component.gameSize()).toBe(unknownSize);
        });

        it('should return the raw size when GAME_SIZE_MAP returns 0', () => {
            fixture = TestBed.createComponent(GameInfoPanelComponent);
            component = fixture.componentInstance;
            // Arrange - Set a value in GAME_SIZE_MAP to 0
            const testSize = 'TestZero' as GameSize;
            (GAME_SIZE_MAP as any)[testSize] = 0;
            (mockGameStateService.gameSize as any).set(testSize);
            fixture.detectChanges(); // Rerun computed property

            // Act & Assert - Check if gameSize returns the raw value
            expect(component.gameSize()).toBe(testSize);
        });

        it('should return the raw size when GAME_SIZE_MAP access throws an error (catch block)', () => {
            // Arrange
            const testSize = GameSize.Medium;
            // Set the service signal *before* component creation
            (mockGameStateService.gameSize as any).set(testSize);

            // Define property to throw *before* component creation
            Object.defineProperty(GAME_SIZE_MAP, testSize, {
                get: () => {
                    throw new Error('Test error accessing game size');
                },
                configurable: true, // Allow deleting/redefining later
            });

            // Create the component *after* setting up the error condition
            fixture = TestBed.createComponent(GameInfoPanelComponent);
            component = fixture.componentInstance;
            fixture.detectChanges(); // Initial detection computes the signal

            // Act
            const result = component.gameSize();

            // Assert - Should return the raw size from the catch block
            expect(result).toBe(testSize);
        });
    });

    describe('playerCount', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(GameInfoPanelComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should return the player count from service', () => {
            // Arrange - Set in beforeEach (2)

            // Act & Assert - Check if playerCount returns the correct value
            expect(component.playerCount()).toBe(2);
        });

        it('should return undefined when playerCount is undefined', () => {
            // Arrange - Set playerCount to undefined
            (mockGameStateService.playerCount as any).set(undefined);
            fixture.detectChanges(); // Rerun computed property

            // Act & Assert - Check if playerCount returns undefined
            expect(component.playerCount()).toBeUndefined();
        });
    });

    describe('currentPlayer', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(GameInfoPanelComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should return the name of the current player', () => {
            // Arrange - Set in beforeEach (Player 1)

            // Act & Assert - Check if currentPlayer returns the correct name
            expect(component.currentPlayer()).toBe('Player 1');
        });

        it('should return a dash when current player is not found', () => {
            // Arrange - Set currentPlayerName to a dash
            (mockGameStateService.currentPlayerName as any).set('—');
            fixture.detectChanges(); // Rerun computed property

            // Act & Assert - Check if currentPlayer returns a dash
            expect(component.currentPlayer()).toBe('—');
        });
    });
});
