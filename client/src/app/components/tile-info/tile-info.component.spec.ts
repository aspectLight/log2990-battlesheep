/* eslint-disable max-lines */
// See comments for disabling some lint errors as they're needed for testing
/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { DestroyRef, Injector, provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AVATAR_DISPLAY_NAMES } from '@app/constants/character-config.constants';
import { DESCRIPTION_TEMPLATES, ITEM_INFO, TILE_INFO } from '@app/constants/element-descriptions.constants';
import { DEFAULT_TOOLTIP_POSITION, TOOLTIP_DISPLAY_DURATION } from '@app/constants/tooltip.constants';
import { CanvasTile } from '@app/interfaces/canvas.interface';
import { InfoTooltipData } from '@app/interfaces/element-info.interface';
import { BoardState, Position } from '@app/interfaces/game.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { SelectedTileService } from '@app/services/selected-tile/selected-tile.service';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { TileInfoComponent } from './tile-info.component';

// Constants for tests
const MOCK_MOUSE_X = 100;
const MOCK_MOUSE_Y = 100;

fdescribe('TileInfoComponent', () => {
    let component: TileInfoComponent;
    let fixture: ComponentFixture<TileInfoComponent>;
    let selectedTileServiceMock: jasmine.SpyObj<SelectedTileService>;
    let boardStateServiceMock: jasmine.SpyObj<BoardStateService>;
    let gameStateServiceMock: jasmine.SpyObj<GameStateService>;
    let gamePlayerServiceMock: jasmine.SpyObj<GamePlayerService>;
    let destroyRefMock: jasmine.SpyObj<DestroyRef>;
    let injectorMock: jasmine.SpyObj<Injector>;

    const selectedPositionSignal = signal<Position | null>(null);

    const mockTooltipData: InfoTooltipData = {
        visible: false,
        title: '',
        description: '',
        position: null,
    };

    const mockPosition: Position = { row: 1, col: 2 };

    // Using partial type for mocking in tests
    const mockPlayer = {
        id: 'player1',
        name: 'Test Player',
        avatar: Avatar.BlueArcher,
        position: { row: 1, col: 2 },
        combatsWon: 5,
        actionsPerRound: 3,
        hasAbandoned: false,
        // These empty objects are just for testing
        spawnPoint: { row: 0, col: 0 },
        attributeModifier: {} as any,
        attributes: {} as any,
        maxAttributes: {} as any,
    };

    const mockBoardState: BoardState = {
        tiles: [
            [
                { type: TileType.Wall, position: { row: 0, col: 0 } } as CanvasTile,
                { type: TileType.Water, position: { row: 0, col: 1 } } as CanvasTile,
                { type: TileType.Grass, position: { row: 0, col: 2 } } as CanvasTile,
            ],
            [
                { type: TileType.Ice, position: { row: 1, col: 0 } } as CanvasTile,
                { type: TileType.Wall, position: { row: 1, col: 1 } } as CanvasTile,
                { type: TileType.Door, doorState: DoorState.Open, position: { row: 1, col: 2 } } as CanvasTile,
            ],
        ],
        items: [],
        dirtyRegions: new Set<Position>(),
    };

    beforeEach(async () => {
        // Install jasmine clock for timing control
        jasmine.clock().install();

        selectedTileServiceMock = jasmine.createSpyObj('SelectedTileService', ['getSelectedPosition', 'getLastSelectedPositionValue']);
        selectedTileServiceMock.getSelectedPosition.and.returnValue(selectedPositionSignal);
        selectedTileServiceMock.getLastSelectedPositionValue.and.returnValue(mockPosition);

        boardStateServiceMock = jasmine.createSpyObj('BoardStateService', ['findItemAtPosition', 'getStateOrDefault']);
        boardStateServiceMock.getStateOrDefault.and.returnValue(mockBoardState);
        boardStateServiceMock.findItemAtPosition.and.returnValue(undefined);

        gameStateServiceMock = jasmine.createSpyObj('GameStateService', []);

        gamePlayerServiceMock = jasmine.createSpyObj('GamePlayerService', ['getPlayers']);
        gamePlayerServiceMock.getPlayers.and.returnValue([]);

        destroyRefMock = jasmine.createSpyObj('DestroyRef', []);

        injectorMock = jasmine.createSpyObj('Injector', []);

        await TestBed.configureTestingModule({
            imports: [TileInfoComponent],
            providers: [
                { provide: SelectedTileService, useValue: selectedTileServiceMock },
                { provide: BoardStateService, useValue: boardStateServiceMock },
                { provide: GameStateService, useValue: gameStateServiceMock },
                { provide: GamePlayerService, useValue: gamePlayerServiceMock },
                { provide: DestroyRef, useValue: destroyRefMock },
                { provide: Injector, useValue: injectorMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(TileInfoComponent);
        component = fixture.componentInstance;

        // Use any to spy on private methods
        const componentAny = component as any;
        spyOn(componentAny, 'showInfoForPosition').and.callThrough();
        spyOn(componentAny, 'updateTooltipPosition').and.callThrough();
        spyOn(componentAny, 'hideTooltip').and.callThrough();
        spyOn(componentAny, 'showTooltip').and.callThrough();
        spyOn(componentAny, 'clearTooltipTimeout').and.callThrough();
        spyOn(componentAny, 'tryShowPlayerInfo').and.callThrough();
        spyOn(componentAny, 'tryShowItemInfo').and.callThrough();
        spyOn(componentAny, 'tryShowTileInfo').and.callThrough();

        spyOn(window, 'clearTimeout');

        fixture.detectChanges();
    });

    afterEach(() => {
        // Uninstall jasmine clock after tests
        jasmine.clock().uninstall();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize with default tooltip data', () => {
        expect(component.tooltipData()).toEqual(mockTooltipData);
    });

    it('should initialize with default tooltip position', () => {
        expect(component.tooltipPosition()).toEqual(DEFAULT_TOOLTIP_POSITION);
    });

    it('should handle mouse movement and update tooltip position', () => {
        // Make tooltip visible
        component.tooltipData.set({ ...mockTooltipData, visible: true });

        // Simulate mouse move event
        const mouseEvent = new MouseEvent('mousemove', {
            clientX: MOCK_MOUSE_X,
            clientY: MOCK_MOUSE_Y,
        });
        component.onMouseMove(mouseEvent);

        expect((component as any).updateTooltipPosition).toHaveBeenCalled();
    });

    it('should not update tooltip position if tooltip is not visible', () => {
        spyOn(component.tooltipPosition, 'set');

        // Ensure tooltip is hidden
        component.tooltipData.set({ ...mockTooltipData, visible: false });

        // Simulate mouse move event
        const mouseEvent = new MouseEvent('mousemove', {
            clientX: MOCK_MOUSE_X,
            clientY: MOCK_MOUSE_Y,
        });
        component.onMouseMove(mouseEvent);

        expect(component.tooltipPosition.set).not.toHaveBeenCalled();
    });

    it('should show player info when a player is at the position', () => {
        gamePlayerServiceMock.getPlayers.and.returnValue([mockPlayer]);

        // Set selected position
        selectedPositionSignal.set(mockPosition);

        expect((component as any).tryShowPlayerInfo).toHaveBeenCalled();
        expect((component as any).showTooltip).toHaveBeenCalledWith({
            title: mockPlayer.name,
            description: DESCRIPTION_TEMPLATES.playerStats(mockPlayer.combatsWon, mockPlayer.actionsPerRound),
        });
    });

    it('should use avatar display name when player name is not available', () => {
        const playerWithoutName = { ...mockPlayer, name: '' };
        gamePlayerServiceMock.getPlayers.and.returnValue([playerWithoutName]);

        // Set selected position
        selectedPositionSignal.set(mockPosition);

        expect((component as any).showTooltip).toHaveBeenCalledWith({
            title: AVATAR_DISPLAY_NAMES[playerWithoutName.avatar],
            description: DESCRIPTION_TEMPLATES.playerStats(playerWithoutName.combatsWon, playerWithoutName.actionsPerRound),
        });
    });

    it('should show item info when an item is at the position', () => {
        const mockItem = { type: ItemType.Flag, position: mockPosition };
        boardStateServiceMock.findItemAtPosition.and.returnValue(mockItem);

        // Set selected position
        selectedPositionSignal.set(mockPosition);

        expect((component as any).tryShowItemInfo).toHaveBeenCalled();
        expect((component as any).showTooltip).toHaveBeenCalledWith({
            title: ITEM_INFO[mockItem.type].name,
            description: ITEM_INFO[mockItem.type].description,
        });
    });

    it('should show tile info when no player or item is at the position', () => {
        // No player, no item at position
        gamePlayerServiceMock.getPlayers.and.returnValue([]);
        boardStateServiceMock.findItemAtPosition.and.returnValue(undefined);

        // Set selected position to a door tile
        const doorPosition = { row: 1, col: 2 };
        selectedPositionSignal.set(doorPosition);

        expect((component as any).tryShowTileInfo).toHaveBeenCalled();

        // The selected tile is a door with open state based on the mockBoardState
        const tileInfo = TILE_INFO[TileType.Door];
        const expectedDescription =
            DESCRIPTION_TEMPLATES.tileDescription(tileInfo.description, tileInfo.effects || '') + DESCRIPTION_TEMPLATES.doorState(DoorState.Open);

        expect((component as any).showTooltip).toHaveBeenCalledWith({
            title: tileInfo.name,
            description: expectedDescription,
        });
    });

    it('should hide tooltip when there is no selected position', () => {
        // First select a position to show the tooltip
        selectedPositionSignal.set(mockPosition);

        // Clear spy calls
        ((component as any).hideTooltip as jasmine.Spy).calls.reset();

        // Then clear the selection
        selectedPositionSignal.set(null);

        expect((component as any).hideTooltip).toHaveBeenCalled();
    });

    it('should clear timeout when component is destroyed', () => {
        component.ngOnDestroy();
        expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
    });

    it('should automatically hide tooltip after display duration', () => {
        // Show tooltip
        (component as any).showTooltip({ title: 'Test', description: 'Description' });

        // Spy on hideTooltip to verify it's called after timeout
        ((component as any).hideTooltip as jasmine.Spy).calls.reset();

        // Advance clock to trigger timeout
        jasmine.clock().tick(TOOLTIP_DISPLAY_DURATION);

        // Verify hideTooltip was called
        expect((component as any).hideTooltip).toHaveBeenCalled();
    });
});
*/
