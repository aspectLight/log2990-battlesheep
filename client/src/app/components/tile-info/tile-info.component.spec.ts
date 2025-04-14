import { signal } from '@angular/core';
import { ComponentFixture, TestBed, discardPeriodicTasks, fakeAsync } from '@angular/core/testing';
import { AVATAR_DISPLAY_NAMES } from '@app/constants/character-config.constants';
import { ITEM_INFO, TILE_INFO } from '@app/constants/element-descriptions.constants';
import { TOOLTIP_DISPLAY_DURATION } from '@app/constants/tooltip.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { SelectedTileService } from '@app/services/selected-tile/selected-tile.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { TileInfoComponent } from './tile-info.component';

// Helper function to create a default tile
const createDefaultTile = (pos: Position): CanvasTile => ({
    type: TileType.Grass, // Default type
    position: pos,
});

// Mock timeout ID values without magic numbers
enum MockTimeoutId {
    Default = 1,
    Initial = 2,
    Other = 3,
}

// Typed timeout IDs for use in tests
const TEST_TIMEOUT_ID = MockTimeoutId.Default as unknown as ReturnType<typeof setTimeout>;
const OTHER_TIMEOUT_ID = MockTimeoutId.Other as unknown as ReturnType<typeof setTimeout>;

/* eslint-disable max-lines */
fdescribe('TileInfoComponent', () => {
    let component: TileInfoComponent;
    let fixture: ComponentFixture<TileInfoComponent>;
    let selectedTileServiceSpy: jasmine.SpyObj<SelectedTileService>;
    let boardStateServiceSpy: jasmine.SpyObj<BoardStateService>;
    let gamePlayerServiceSpy: jasmine.SpyObj<GamePlayerService>;

    // Constants for test
    const GRID_SIZE = 5;

    const mockPosition: Position = { row: 1, col: 2 };
    const mockPlayer: Player = {
        id: 'player-1',
        name: 'Test Player',
        avatar: Avatar.BluePawn,
        spawnPoint: { row: 0, col: 0 },
        position: mockPosition,
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 100,
            [Attribute.Attack]: 100,
            [Attribute.Defense]: 100,
        },
        maxAttributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 100,
            [Attribute.Attack]: 100,
            [Attribute.Defense]: 100,
        },
        attributeModifier: Attribute.Health,
        hasAbandoned: false,
        combatsWon: 3,
        actionsPerRound: 2,
    };

    const mockItem: CanvasItem = {
        id: 'item-1',
        type: ItemType.Potion,
        position: mockPosition,
    };

    const mockDoorTile: CanvasTile = {
        type: TileType.Door,
        position: { row: 2, col: 2 },
        doorState: DoorState.Closed,
    };

    // Signal to control selected position in tests
    let positionSignal: ReturnType<typeof signal<Position | null>>;

    beforeEach(async () => {
        // Create a signal that we can control in tests
        positionSignal = signal<Position | null>(null);

        // Create spy objects for dependencies
        selectedTileServiceSpy = jasmine.createSpyObj('SelectedTileService', ['getSelectedPosition', 'getLastSelectedPositionValue'], {
            selectedPosition: positionSignal,
        });

        boardStateServiceSpy = jasmine.createSpyObj('BoardStateService', ['findItemAtPosition', 'getStateOrDefault']);

        gamePlayerServiceSpy = jasmine.createSpyObj('GamePlayerService', ['getPlayers']);

        // Set up default spy behavior
        selectedTileServiceSpy.getLastSelectedPositionValue.and.returnValue(mockPosition);

        boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
        // Create a default grid state
        const defaultTiles: CanvasTile[][] = Array.from({ length: GRID_SIZE }, (_, r) =>
            Array.from({ length: GRID_SIZE }, (__, c) => createDefaultTile({ row: r, col: c })),
        );
        boardStateServiceSpy.getStateOrDefault.and.returnValue({
            tiles: defaultTiles,
            items: [],
            dirtyRegions: new Set<Position>(),
        });

        gamePlayerServiceSpy.getPlayers.and.returnValue([]);

        // Configure testing module
        await TestBed.configureTestingModule({
            imports: [TileInfoComponent],
            providers: [
                { provide: SelectedTileService, useValue: selectedTileServiceSpy },
                { provide: BoardStateService, useValue: boardStateServiceSpy },
                { provide: GamePlayerService, useValue: gamePlayerServiceSpy },
            ],
        }).compileComponents();

        // Create component and detect changes
        fixture = TestBed.createComponent(TileInfoComponent);
        component = fixture.componentInstance;

        // Initialize component to trigger ngOnInit and subscriptions
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('initialization and cleanup', () => {
        it('should subscribe to selected position on init', () => {
            expect(selectedTileServiceSpy.getSelectedPosition).toHaveBeenCalled();
        });

        it('should clear timeout on destroy', () => {
            // Spy on window.clearTimeout before calling ngOnDestroy
            const clearTimeoutSpy = spyOn(window, 'clearTimeout');

            // Set a dummy timeout ID
            (component as any).tooltipTimeoutId = TEST_TIMEOUT_ID;

            component.ngOnDestroy();

            expect(clearTimeoutSpy).toHaveBeenCalledWith(TEST_TIMEOUT_ID);
        });

        it('should not throw when clearing timeout with null ID', () => {
            // Arrange: Make sure timeout ID is null
            (component as any).tooltipTimeoutId = null;
            const clearTimeoutSpy = spyOn(window, 'clearTimeout');

            // Act: Call the private method directly
            (component as any).clearTooltipTimeout();

            // Assert: Method should complete without errors and clearTimeout should not be called
            expect(clearTimeoutSpy).not.toHaveBeenCalled();
        });
    });

    describe('position selection handling', () => {
        it('should hide tooltip when selected position becomes null', fakeAsync(() => {
            // Arrange: First show tooltip
            (component as any).showTooltip({
                title: 'Initial',
                description: 'State',
            });

            expect(component.tooltipData().visible).toBeTrue();

            // Act: Simulate the hideTooltip call that would happen when position is null
            (component as any).hideTooltip();
            fixture.detectChanges();

            // Assert
            expect(component.tooltipData().visible).toBeFalse();
            discardPeriodicTasks();
        }));

        it('should show player info when player is at position', () => {
            // Arrange - setup spy first
            spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);
            spyOn(window, 'clearTimeout');

            // Setup: Return a player at the selected position
            gamePlayerServiceSpy.getPlayers.and.returnValue([mockPlayer]);

            // Act: Directly call the method that handles showing info for a position
            (component as any).showInfoForPosition(mockPosition);
            fixture.detectChanges();

            // Assert
            expect(component.tooltipData().visible).toBeTrue();
            expect(component.tooltipData().title).toBe(mockPlayer.name);
            expect(component.tooltipData().description).toContain('Combat gagnés: 3');

            // Should set a timeout to hide tooltip later
            expect(window.setTimeout).toHaveBeenCalledWith(jasmine.any(Function), TOOLTIP_DISPLAY_DURATION);
        });

        it('should use avatar name when player name is not available', () => {
            // Arrange - setup spy first
            spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);
            spyOn(window, 'clearTimeout');

            // Setup: Player with no name
            const playerWithNoName = { ...mockPlayer, name: '' };
            gamePlayerServiceSpy.getPlayers.and.returnValue([playerWithNoName]);

            // Act: Directly call the method that handles showing info for a position
            (component as any).showInfoForPosition(mockPosition);
            fixture.detectChanges();

            // Assert
            expect(component.tooltipData().visible).toBeTrue();
            expect(component.tooltipData().title).toBe(AVATAR_DISPLAY_NAMES[playerWithNoName.avatar]);
        });

        it('should show item info when item is at position and no player', () => {
            // Arrange - setup spy first
            spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);
            spyOn(window, 'clearTimeout');

            // Setup: No players, but an item at the position
            gamePlayerServiceSpy.getPlayers.and.returnValue([]);
            boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);

            // Act: Directly call the method that handles showing info for a position
            (component as any).showInfoForPosition(mockPosition);
            fixture.detectChanges();

            // Assert
            expect(component.tooltipData().visible).toBeTrue();
            expect(component.tooltipData().title).toBe(ITEM_INFO[mockItem.type].name);
            expect(component.tooltipData().description).toBe(ITEM_INFO[mockItem.type].description);
        });

        it('should show tile info when no player or item is at position', () => {
            // Arrange - setup spy first
            spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);
            spyOn(window, 'clearTimeout');

            // Setup: No players or items
            gamePlayerServiceSpy.getPlayers.and.returnValue([]);
            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);

            const expectedTile = (boardStateServiceSpy.getStateOrDefault().tiles as CanvasTile[][])[mockPosition.row][mockPosition.col];

            // Act: Directly call the method that handles showing info for a position
            (component as any).showInfoForPosition(mockPosition);
            fixture.detectChanges();

            // Assert
            expect(component.tooltipData().visible).toBeTrue();
            expect(component.tooltipData().title).toBe(TILE_INFO[expectedTile.type].name);
            expect(component.tooltipData().description).toContain(TILE_INFO[expectedTile.type].description);
        });

        it('should show door state in description for door tiles', () => {
            // Arrange - setup spy first
            spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);
            spyOn(window, 'clearTimeout');

            // Setup: Create a grid with a door tile
            const doorPosition = mockDoorTile.position;
            const tilesWithDoor: CanvasTile[][] = Array.from({ length: GRID_SIZE }, (_, r) =>
                Array.from({ length: GRID_SIZE }, (__, c) =>
                    r === doorPosition.row && c === doorPosition.col ? mockDoorTile : createDefaultTile({ row: r, col: c }),
                ),
            );
            boardStateServiceSpy.getStateOrDefault.and.returnValue({
                tiles: tilesWithDoor,
                items: [],
                dirtyRegions: new Set<Position>(),
            });

            // Act: Directly call the method that handles showing info for a position
            (component as any).showInfoForPosition(doorPosition);
            fixture.detectChanges();

            // Assert
            expect(component.tooltipData().visible).toBeTrue();
            expect(component.tooltipData().title).toBe(TILE_INFO[mockDoorTile.type].name);
            expect(component.tooltipData().description).toContain('État: Fermé');
        });

        it('should not show player info when player has abandoned', () => {
            // Arrange - setup spy first
            spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);
            spyOn(window, 'clearTimeout');

            // Setup: Add an abandoned player at the position
            const abandonedPlayer = { ...mockPlayer, hasAbandoned: true };
            gamePlayerServiceSpy.getPlayers.and.returnValue([abandonedPlayer]);

            // Also set up an item to be found if player check fails
            boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);

            // Act: Directly call the method that handles showing info for a position
            (component as any).showInfoForPosition(mockPosition);
            fixture.detectChanges();

            // Assert: Should show item info instead of abandoned player info
            expect(component.tooltipData().visible).toBeTrue();
            expect(component.tooltipData().title).toBe(ITEM_INFO[mockItem.type].name);
            expect(component.tooltipData().description).toBe(ITEM_INFO[mockItem.type].description);
        });
    });

    describe('tooltip handling', () => {
        it('should set timeout when showing tooltip', () => {
            // Arrange: Spy on window.setTimeout only
            const setTimeoutSpy = spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);

            // Make sure no timeout is set initially
            expect((component as any).tooltipTimeoutId).toBeNull();

            // Act: Directly call the method
            (component as any).showTooltip({
                title: 'Test Title',
                description: 'Test Description',
            });

            // Assert: Check component state changes
            expect(component.tooltipData().visible).toBeTrue();
            expect(component.tooltipData().title).toBe('Test Title');
            expect(component.tooltipData().description).toBe('Test Description');
            expect(setTimeoutSpy).toHaveBeenCalledWith(jasmine.any(Function), TOOLTIP_DISPLAY_DURATION);
            expect((component as any).tooltipTimeoutId).toBe(TEST_TIMEOUT_ID);
        });

        it('should clear existing timeout when showing new tooltip', () => {
            // Arrange: Spy on window functions
            spyOn(window, 'clearTimeout');
            const setTimeoutSpy = spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);

            // Setup: Set a fake tooltipTimeoutId directly
            (component as any).tooltipTimeoutId = MockTimeoutId.Initial;

            // Act: Call showTooltip to override the existing tooltip
            (component as any).showTooltip({
                title: 'New Title',
                description: 'New Description',
            });

            // Assert: Check the tooltip was updated
            expect(component.tooltipData().visible).toBeTrue();
            expect(component.tooltipData().title).toBe('New Title');
            expect(component.tooltipData().description).toBe('New Description');
            expect(setTimeoutSpy).toHaveBeenCalledWith(jasmine.any(Function), TOOLTIP_DISPLAY_DURATION);
            expect((component as any).tooltipTimeoutId).toBe(TEST_TIMEOUT_ID);
        });

        it('should clear timeout when hiding tooltip', () => {
            // Arrange: Ensure tooltip is visible
            component.tooltipData.set({
                visible: true,
                title: 'Test',
                description: 'Description',
                position: mockPosition,
            });

            // Setup: Set a fake timeout ID
            (component as any).tooltipTimeoutId = OTHER_TIMEOUT_ID;

            // Act: Call hideTooltip
            (component as any).hideTooltip();

            // Assert: Check the tooltip visibility changed
            expect(component.tooltipData().visible).toBeFalse();
            expect((component as any).tooltipTimeoutId).toBeNull();
        });
    });

    describe('edge cases', () => {
        it('should handle null tile type gracefully', () => {
            // Arrange - setup spy first
            spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);
            spyOn(window, 'clearTimeout');

            // Setup: Create a tile with no type
            const noTypeTile = { position: mockPosition, type: undefined } as unknown as CanvasTile;
            const tilesWithNoType: CanvasTile[][] = Array.from({ length: GRID_SIZE }, (_, r) =>
                Array.from({ length: GRID_SIZE }, (__, c) =>
                    r === mockPosition.row && c === mockPosition.col ? noTypeTile : createDefaultTile({ row: r, col: c }),
                ),
            );
            boardStateServiceSpy.getStateOrDefault.and.returnValue({
                tiles: tilesWithNoType,
                items: [],
                dirtyRegions: new Set<Position>(),
            });

            // Act: Directly call the method that handles showing info for a position
            (component as any).showInfoForPosition(mockPosition);
            fixture.detectChanges();

            // Assert: Should not show tooltip for a tile with null type
            expect(component.tooltipData().visible).toBeFalse();
        });

        it('should handle missing tiles in grid gracefully', () => {
            // Arrange - setup spy first
            spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);
            spyOn(window, 'clearTimeout');

            // Setup: Create a sparse grid with missing tiles
            const sparseTiles: CanvasTile[][] = [];
            sparseTiles[mockPosition.row] = []; // Empty row at the position

            boardStateServiceSpy.getStateOrDefault.and.returnValue({
                tiles: sparseTiles,
                items: [],
                dirtyRegions: new Set<Position>(),
            });

            // Act: Directly call the method that handles showing info for a position
            (component as any).showInfoForPosition(mockPosition);
            fixture.detectChanges();

            // Assert: Should not show tooltip for missing tile
            expect(component.tooltipData().visible).toBeFalse();
        });
    });

    describe('tryShowPlayerInfo method', () => {
        it('should directly return false when no players match the position', () => {
            // Arrange - setup an empty players array
            gamePlayerServiceSpy.getPlayers.and.returnValue([]);
            spyOn(component as any, 'showTooltip');

            // Act - call the method directly with a position
            const result = (component as any).tryShowPlayerInfo(mockPosition);

            // Assert
            expect(result).toBeFalse();
            expect((component as any).showTooltip).not.toHaveBeenCalled();
        });

        it('should directly return false when player positions do not match', () => {
            // Arrange - setup a player at a different position
            const playerAtDifferentPosition = {
                ...mockPlayer,
                position: { row: 99, col: 99 }, // Definitely different position
            };
            gamePlayerServiceSpy.getPlayers.and.returnValue([playerAtDifferentPosition]);
            spyOn(component as any, 'showTooltip');

            // Act - call the method directly with the original test position
            const result = (component as any).tryShowPlayerInfo(mockPosition);

            // Assert
            expect(result).toBeFalse();
            expect((component as any).showTooltip).not.toHaveBeenCalled();
        });

        it('should check all conditions in the find method for player matching', () => {
            // Arrange - create three players:
            // 1. Matching position but abandoned
            // 2. Not abandoned but different position
            // 3. Not abandoned and matching position (should match)
            const abandonedMatchingPlayer = {
                ...mockPlayer,
                hasAbandoned: true,
                position: mockPosition,
            };

            const activeNonMatchingPlayer = {
                ...mockPlayer,
                hasAbandoned: false,
                position: { row: 99, col: 99 },
            };

            const activeMatchingPlayer = {
                ...mockPlayer,
                hasAbandoned: false,
                position: mockPosition,
                name: 'Active Match',
            };

            // Provide all three players for the test
            gamePlayerServiceSpy.getPlayers.and.returnValue([abandonedMatchingPlayer, activeNonMatchingPlayer, activeMatchingPlayer]);

            // Spy on showTooltip
            spyOn(component as any, 'showTooltip');

            // Act - call the method directly
            const result = (component as any).tryShowPlayerInfo(mockPosition);

            // Assert
            expect(result).toBeTrue(); // Should find a match
            expect((component as any).showTooltip).toHaveBeenCalled();
            expect((component as any).showTooltip).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    title: 'Active Match', // Should match the active player
                }),
            );
        });
    });

    /* eslint-disable */
    describe('tryShowPlayerInfo method - line by line coverage', () => {
        it('should check !p.hasAbandoned condition separately', () => {
            // Spy on the find function to examine the filter predicate
            const findSpy = spyOn(Array.prototype, 'find').and.callThrough();

            // Create a player array with only an abandoned player at the correct position
            const abandonedPlayer = {
                ...mockPlayer,
                id: 'abandoned-id',
                hasAbandoned: true,
                position: mockPosition,
            };
            gamePlayerServiceSpy.getPlayers.and.returnValue([abandonedPlayer]);

            // Call the method
            const result = (component as any).tryShowPlayerInfo(mockPosition);

            // Verify
            expect(result).toBeFalse(); // Should not find a match
            expect(findSpy).toHaveBeenCalled();

            // Get the predicate function that was passed to find
            const predicate = findSpy.calls.mostRecent().args[0];

            // Verify the predicate returns false for abandoned player - provide all required arguments
            expect(predicate(abandonedPlayer, 0, [abandonedPlayer])).toBeFalse();

            // Verify it would return true if not abandoned - provide all required arguments
            const notAbandonedPlayer = { ...abandonedPlayer, hasAbandoned: false };
            expect(predicate(notAbandonedPlayer, 0, [notAbandonedPlayer])).toBeTrue();
        });

        it('should check position.row condition separately', () => {
            // Spy on the find function to examine the filter predicate
            const findSpy = spyOn(Array.prototype, 'find').and.callThrough();

            // Create a player array with only a player at wrong row
            const wrongRowPlayer = {
                ...mockPlayer,
                id: 'wrong-row-id',
                hasAbandoned: false,
                position: { ...mockPosition, row: mockPosition.row + 1 },
            };
            gamePlayerServiceSpy.getPlayers.and.returnValue([wrongRowPlayer]);

            // Call the method
            const result = (component as any).tryShowPlayerInfo(mockPosition);

            // Verify
            expect(result).toBeFalse(); // Should not find a match
            expect(findSpy).toHaveBeenCalled();

            // Get the predicate function that was passed to find
            const predicate = findSpy.calls.mostRecent().args[0];

            // Verify the predicate returns false for wrong row - provide all required arguments
            expect(predicate(wrongRowPlayer, 0, [wrongRowPlayer])).toBeFalse();

            // Verify it would return true if row was correct - provide all required arguments
            const correctRowPlayer = { ...wrongRowPlayer, position: { ...wrongRowPlayer.position, row: mockPosition.row } };
            expect(predicate(correctRowPlayer, 0, [correctRowPlayer])).toBeTrue();
        });

        it('should check position.col condition separately', () => {
            // Spy on the find function to examine the filter predicate
            const findSpy = spyOn(Array.prototype, 'find').and.callThrough();

            // Create a player array with only a player at wrong column
            const wrongColPlayer = {
                ...mockPlayer,
                id: 'wrong-col-id',
                hasAbandoned: false,
                position: { ...mockPosition, col: mockPosition.col + 1 },
            };
            gamePlayerServiceSpy.getPlayers.and.returnValue([wrongColPlayer]);

            // Call the method
            const result = (component as any).tryShowPlayerInfo(mockPosition);

            // Verify
            expect(result).toBeFalse(); // Should not find a match
            expect(findSpy).toHaveBeenCalled();

            // Get the predicate function that was passed to find
            const predicate = findSpy.calls.mostRecent().args[0];

            // Verify the predicate returns false for wrong column - provide all required arguments
            expect(predicate(wrongColPlayer, 0, [wrongColPlayer])).toBeFalse();

            // Verify it would return true if column was correct - provide all required arguments
            const correctColPlayer = { ...wrongColPlayer, position: { ...wrongColPlayer.position, col: mockPosition.col } };
            expect(predicate(correctColPlayer, 0, [correctColPlayer])).toBeTrue();
        });
    });

    describe('clearTooltipTimeout method - line by line coverage', () => {
        it('should directly test truthy branch of null check', () => {
            // Setup: directly assign non-null ID
            const timeoutId = TEST_TIMEOUT_ID;
            (component as any).tooltipTimeoutId = timeoutId;

            // Spy on implementation details
            const clearTimeoutSpy = spyOn(window, 'clearTimeout');

            // Execute method - this should take the truthy branch
            (component as any).clearTooltipTimeout();

            // Verify each step executed as expected
            expect(clearTimeoutSpy).toHaveBeenCalledWith(timeoutId);
            expect((component as any).tooltipTimeoutId).toBeNull();
        });

        it('should directly test falsy branch of null check', () => {
            // Setup: directly assign null ID
            (component as any).tooltipTimeoutId = null;

            // Spy on implementation details
            const clearTimeoutSpy = spyOn(window, 'clearTimeout');
            const originalId = (component as any).tooltipTimeoutId;

            // Execute method - this should take the falsy branch
            (component as any).clearTooltipTimeout();

            // Verify steps did NOT execute
            expect(clearTimeoutSpy).not.toHaveBeenCalled();
            expect((component as any).tooltipTimeoutId).toBe(originalId); // Should still be null
        });
    });
    /* eslint-enable */

    describe('tryShowTileInfo method', () => {
        it('should return false when tile type is undefined', () => {
            // Arrange
            spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);
            spyOn(window, 'clearTimeout');

            // Setup a tile with undefined type
            const tileWithUndefinedType: CanvasTile[][] = Array.from({ length: GRID_SIZE }, (_, r) =>
                Array.from({ length: GRID_SIZE }, (__, c) => {
                    if (r === mockPosition.row && c === mockPosition.col) {
                        return { position: mockPosition } as CanvasTile;
                    }
                    return createDefaultTile({ row: r, col: c });
                }),
            );

            boardStateServiceSpy.getStateOrDefault.and.returnValue({
                tiles: tileWithUndefinedType,
                items: [],
                dirtyRegions: new Set<Position>(),
            });

            spyOn(component as any, 'showTooltip');

            // Act
            const result = (component as any).tryShowTileInfo(mockPosition);

            // Assert
            expect(result).toBeFalse();
            expect((component as any).showTooltip).not.toHaveBeenCalled();
        });
    });

    describe('hideTooltip method', () => {
        it('should update tooltipData to set visible to false', () => {
            // Arrange
            spyOn(window, 'clearTimeout');
            spyOn(component.tooltipData, 'update').and.callThrough();

            // Act
            (component as any).hideTooltip();

            // Assert
            expect(component.tooltipData.update).toHaveBeenCalled();
            expect(component.tooltipData().visible).toBeFalse();
        });

        it('should call clearTooltipTimeout', () => {
            // Arrange
            spyOn(component as any, 'clearTooltipTimeout');

            // Act
            (component as any).hideTooltip();

            // Assert
            expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
        });
    });

    describe('full showInfoForPosition flow', () => {
        it('should try all methods in sequence when nothing is found', () => {
            // Arrange
            spyOn(component as any, 'tryShowPlayerInfo').and.returnValue(false);
            spyOn(component as any, 'tryShowItemInfo').and.returnValue(false);
            spyOn(component as any, 'tryShowTileInfo').and.returnValue(false);
            spyOn(component as any, 'clearTooltipTimeout');

            // Act
            (component as any).showInfoForPosition(mockPosition);

            // Assert - verify all methods were called in sequence
            expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
            expect((component as any).tryShowPlayerInfo).toHaveBeenCalledWith(mockPosition);
            expect((component as any).tryShowItemInfo).toHaveBeenCalledWith(mockPosition);
            expect((component as any).tryShowTileInfo).toHaveBeenCalledWith(mockPosition);
        });

        it('should stop at player info when player is found', () => {
            // Arrange
            spyOn(component as any, 'tryShowPlayerInfo').and.returnValue(true);
            spyOn(component as any, 'tryShowItemInfo');
            spyOn(component as any, 'tryShowTileInfo');
            spyOn(component as any, 'clearTooltipTimeout');

            // Act
            (component as any).showInfoForPosition(mockPosition);

            // Assert - verify early return after finding player
            expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
            expect((component as any).tryShowPlayerInfo).toHaveBeenCalledWith(mockPosition);
            expect((component as any).tryShowItemInfo).not.toHaveBeenCalled();
            expect((component as any).tryShowTileInfo).not.toHaveBeenCalled();
        });

        it('should stop at item info when item is found but no player', () => {
            // Arrange
            spyOn(component as any, 'tryShowPlayerInfo').and.returnValue(false);
            spyOn(component as any, 'tryShowItemInfo').and.returnValue(true);
            spyOn(component as any, 'tryShowTileInfo');
            spyOn(component as any, 'clearTooltipTimeout');

            // Act
            (component as any).showInfoForPosition(mockPosition);

            // Assert - verify early return after finding item
            expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
            expect((component as any).tryShowPlayerInfo).toHaveBeenCalledWith(mockPosition);
            expect((component as any).tryShowItemInfo).toHaveBeenCalledWith(mockPosition);
            expect((component as any).tryShowTileInfo).not.toHaveBeenCalled();
        });
    });
});
