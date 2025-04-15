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
            // Arrange: First show tooltip with elements array
            (component as any).showTooltip([
                {
                    title: 'Initial',
                    description: 'State',
                },
            ]);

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
            expect(component.tooltipData().elements[0].title).toBe(mockPlayer.name);
            expect(component.tooltipData().elements[0].description).toContain('Combat gagnés: 3');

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
            expect(component.tooltipData().elements[0].title).toBe(AVATAR_DISPLAY_NAMES[playerWithNoName.avatar]);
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
            expect(component.tooltipData().elements[0].title).toBe(ITEM_INFO[mockItem.type].name);
            expect(component.tooltipData().elements[0].description).toBe(ITEM_INFO[mockItem.type].description);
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
            expect(component.tooltipData().elements[0].title).toBe(TILE_INFO[expectedTile.type].name);
            expect(component.tooltipData().elements[0].description).toContain(TILE_INFO[expectedTile.type].description);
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
            expect(component.tooltipData().elements[0].title).toBe(TILE_INFO[mockDoorTile.type].name);
            expect(component.tooltipData().elements[0].description).toContain('État: Fermé');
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
            expect(component.tooltipData().elements[0].title).toBe(ITEM_INFO[mockItem.type].name);
            expect(component.tooltipData().elements[0].description).toBe(ITEM_INFO[mockItem.type].description);
        });
    });

    describe('tooltip handling', () => {
        it('should set timeout when showing tooltip', () => {
            // Arrange: Spy on window.setTimeout only
            const setTimeoutSpy = spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);

            // Make sure no timeout is set initially
            expect((component as any).tooltipTimeoutId).toBeNull();

            // Act: Directly call the method with array of elements
            (component as any).showTooltip([
                {
                    title: 'Test Title',
                    description: 'Test Description',
                },
            ]);

            // Assert: Check component state changes
            expect(component.tooltipData().visible).toBeTrue();
            expect(component.tooltipData().elements[0].title).toBe('Test Title');
            expect(component.tooltipData().elements[0].description).toBe('Test Description');
            expect(setTimeoutSpy).toHaveBeenCalledWith(jasmine.any(Function), TOOLTIP_DISPLAY_DURATION);
            expect((component as any).tooltipTimeoutId).toBe(TEST_TIMEOUT_ID);
        });

        it('should clear existing timeout when showing new tooltip', () => {
            // Arrange: Spy on window functions
            spyOn(window, 'clearTimeout');
            const setTimeoutSpy = spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID);

            // Setup: Set a fake tooltipTimeoutId directly
            (component as any).tooltipTimeoutId = MockTimeoutId.Initial;

            // Act: Call showTooltip with array of elements to override the existing tooltip
            (component as any).showTooltip([
                {
                    title: 'New Title',
                    description: 'New Description',
                },
            ]);

            // Assert: Check the tooltip was updated
            expect(component.tooltipData().visible).toBeTrue();
            expect(component.tooltipData().elements[0].title).toBe('New Title');
            expect(component.tooltipData().elements[0].description).toBe('New Description');
            expect(setTimeoutSpy).toHaveBeenCalledWith(jasmine.any(Function), TOOLTIP_DISPLAY_DURATION);
            expect((component as any).tooltipTimeoutId).toBe(TEST_TIMEOUT_ID);
        });

        it('should clear timeout when hiding tooltip', () => {
            // Arrange: Ensure tooltip is visible with elements array
            component.tooltipData.set({
                visible: true,
                elements: [
                    {
                        title: 'Test',
                        description: 'Description',
                    },
                ],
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

    describe('getPlayerInfo method', () => {
        it('should directly return null when no players match the position', () => {
            // Arrange - setup an empty players array
            gamePlayerServiceSpy.getPlayers.and.returnValue([]);

            // Act - call the method directly with a position
            const result = (component as any).getPlayerInfo(mockPosition);

            // Assert
            expect(result).toBeNull();
        });

        it('should directly return null when player positions do not match', () => {
            // Arrange - setup a player at a different position
            const playerAtDifferentPosition = {
                ...mockPlayer,
                position: { row: 99, col: 99 }, // Definitely different position
            };
            gamePlayerServiceSpy.getPlayers.and.returnValue([playerAtDifferentPosition]);

            // Act - call the method directly with the original test position
            const result = (component as any).getPlayerInfo(mockPosition);

            // Assert
            expect(result).toBeNull();
        });

        it('should return a TooltipElement when a valid player is found', () => {
            // Arrange - create a valid player at the test position
            const activeMatchingPlayer = {
                ...mockPlayer,
                hasAbandoned: false,
                position: mockPosition,
                name: 'Active Match',
            };

            // Provide the player for the test
            gamePlayerServiceSpy.getPlayers.and.returnValue([activeMatchingPlayer]);

            // Act - call the method directly
            const result = (component as any).getPlayerInfo(mockPosition);

            // Assert
            expect(result).not.toBeNull();
            expect(result?.title).toBe('Active Match');
            expect(result?.description).toContain('Combat gagnés: 3');
        });

        it('should check player abandonment condition', () => {
            // Create a player array with only an abandoned player at the correct position
            const abandonedPlayer = {
                ...mockPlayer,
                id: 'abandoned-id',
                hasAbandoned: true,
                position: mockPosition,
            };
            gamePlayerServiceSpy.getPlayers.and.returnValue([abandonedPlayer]);

            // Call the method
            const result = (component as any).getPlayerInfo(mockPosition);

            // Verify it returns null for abandoned player
            expect(result).toBeNull();

            // Now test with non-abandoned player
            const notAbandonedPlayer = { ...abandonedPlayer, hasAbandoned: false };
            gamePlayerServiceSpy.getPlayers.and.returnValue([notAbandonedPlayer]);

            // Call again and verify
            const secondResult = (component as any).getPlayerInfo(mockPosition);
            expect(secondResult).not.toBeNull();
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

    describe('getTileInfo method', () => {
        it('should return null when tile type is undefined', () => {
            // Arrange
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

            // Act
            const result = (component as any).getTileInfo(mockPosition);

            // Assert
            expect(result).toBeNull();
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
        it('should create elements array from all available info sources', () => {
            // Arrange
            spyOn(component as any, 'getPlayerInfo').and.returnValue({
                title: 'Player Title',
                description: 'Player Description',
            });

            spyOn(component as any, 'getItemInfo').and.returnValue({
                title: 'Item Title',
                description: 'Item Description',
            });

            spyOn(component as any, 'getTileInfo').and.returnValue({
                title: 'Tile Title',
                description: 'Tile Description',
            });

            spyOn(component as any, 'showTooltip');
            spyOn(component as any, 'clearTooltipTimeout');

            // Act
            (component as any).showInfoForPosition(mockPosition);

            // Assert - verify all methods were called
            expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
            expect((component as any).getPlayerInfo).toHaveBeenCalledWith(mockPosition);
            expect((component as any).getItemInfo).toHaveBeenCalledWith(mockPosition);
            expect((component as any).getTileInfo).toHaveBeenCalledWith(mockPosition);

            // Should call showTooltip with all elements
            expect((component as any).showTooltip).toHaveBeenCalledWith([
                {
                    title: 'Player Title',
                    description: 'Player Description',
                },
                {
                    title: 'Item Title',
                    description: 'Item Description',
                },
                {
                    title: 'Tile Title',
                    description: 'Tile Description',
                },
            ]);
        });

        it('should not show tooltip when no elements are created', () => {
            // Arrange
            spyOn(component as any, 'getPlayerInfo').and.returnValue(null);
            spyOn(component as any, 'getItemInfo').and.returnValue(null);
            spyOn(component as any, 'getTileInfo').and.returnValue(null);

            spyOn(component as any, 'showTooltip');
            spyOn(component as any, 'hideTooltip');
            spyOn(component as any, 'clearTooltipTimeout');

            // Act
            (component as any).showInfoForPosition(mockPosition);

            // Assert
            expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
            expect((component as any).getPlayerInfo).toHaveBeenCalledWith(mockPosition);
            expect((component as any).getItemInfo).toHaveBeenCalledWith(mockPosition);
            expect((component as any).getTileInfo).toHaveBeenCalledWith(mockPosition);

            // Should call hideTooltip when no elements are available
            expect((component as any).showTooltip).not.toHaveBeenCalled();
            expect((component as any).hideTooltip).toHaveBeenCalled();
        });
    });
});
