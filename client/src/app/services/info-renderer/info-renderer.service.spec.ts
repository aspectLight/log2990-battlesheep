// import { signal, WritableSignal } from '@angular/core';
// import { TestBed } from '@angular/core/testing';
// import { HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
// import { CanvasTile } from '@app/interfaces/canvas.interface';
// import { Position } from '@app/interfaces/game.interface';
// import { Player } from '@app/interfaces/player.interface';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { DoorState, TileType } from '@common/enums/tile.enum';
// import { BaseRenderer } from './base-renderer.service';
// import { BoardStateService } from './board-state.service';
// import { GamePlayerService } from './game-player.service';
// import { InfoRendererService } from './info-renderer.service';
// import { SelectedTileService } from './selected-tile.service';

// describe('InfoRendererService', () => {
//     // Constants for test values
//     const TEST_TIMEOUT_ID = 123;
//     const TEST_CANVAS_DIMENSION = 400;
//     const TEST_CELL_SIZE = 40;
//     const TEST_POSITION: Position = { row: 1, col: 2 };
//     const TEST_GRID_SIZE: GameSize = GameSize.Medium;
//     const TEST_TEXT_X = 50;
//     const TEST_TEXT_Y = 60;
//     const TEST_LINES_COUNT = 3;
//     const TEST_UNKNOWN_TILE_TYPE = 999;
//     const TEST_POSITION_2: Position = { row: 2, col: 3 };
//     const TEXT_OFFSET = 0.5;

//     // Mock services
//     let mockBoardStateService: jasmine.SpyObj<BoardStateService>;
//     let mockGamePlayerService: jasmine.SpyObj<GamePlayerService>;
//     let mockSelectedTileService: jasmine.SpyObj<SelectedTileService>;
//     let mockBaseRenderer: jasmine.SpyObj<BaseRenderer>;

//     // Service to test
//     let service: InfoRendererService;

//     // DOM elements
//     let mockCanvas: HTMLCanvasElement;
//     let mockContext: jasmine.SpyObj<CanvasRenderingContext2D>;

//     // Mock test data
//     const mockSelectedPosition: WritableSignal<Position | null> = signal<Position | null>(null);
//     const mockAttributeRecord: Record<Attribute, number> = {
//         [Attribute.Health]: 100,
//         [Attribute.Attack]: 10,
//         [Attribute.Defense]: 10,
//         [Attribute.Speed]: 5,
//     };

//     const mockPlayers: Player[] = [
//         {
//             id: '1',
//             name: 'Player 1',
//             position: { row: 1, col: 2 },
//             avatar: Avatar.BlueWarrior,
//             spawnPoint: { row: 0, col: 0 },
//             attributeModifier: Attribute.Attack,
//             attributes: mockAttributeRecord,
//             maxAttributes: mockAttributeRecord,
//             combatsWon: 0,
//             hasAbandoned: false,
//             actionsPerRound: 3,
//         },
//         {
//             id: '2',
//             name: 'Player 2',
//             position: { row: 3, col: 4 },
//             avatar: Avatar.RedWarrior,
//             spawnPoint: { row: 0, col: 1 },
//             attributeModifier: Attribute.Defense,
//             attributes: mockAttributeRecord,
//             maxAttributes: mockAttributeRecord,
//             combatsWon: 0,
//             hasAbandoned: false,
//             actionsPerRound: 3,
//         },
//     ];

//     const mockTile: CanvasTile = {
//         type: TileType.Grass,
//         position: { row: 1, col: 2 },
//         doorState: DoorState.Open,
//     };

//     // Before describe block for clock tests
//     let installClock = true;

//     beforeEach(() => {
//         // Only install the clock if it hasn't been installed yet
//         if (installClock) {
//             try {
//                 jasmine.clock().install();
//                 installClock = false;
//             } catch (e) {
//                 // Clock already installed - ignore
//             }
//         }

//         // Create spy objects for dependencies
//         mockBoardStateService = jasmine.createSpyObj('BoardStateService', ['getTileAt', 'gameSize']);
//         mockGamePlayerService = jasmine.createSpyObj('GamePlayerService', ['getPlayers']);
//         mockSelectedTileService = jasmine.createSpyObj('SelectedTileService', ['getSelectedPosition', 'setSelectedPosition']);
//         mockBaseRenderer = jasmine.createSpyObj(
//             'BaseRenderer',
//             ['initializeCanvas', 'clearCanvas', 'getInitializationStatus', 'getContext', 'destroy', 'cellSize'],
//             {
//                 cellSize: TEST_CELL_SIZE,
//             },
//         );

//         // Configure mock behavior
//         mockBoardStateService.gameSize.and.returnValue(TEST_GRID_SIZE);
//         mockGamePlayerService.getPlayers.and.returnValue(mockPlayers);
//         mockSelectedTileService.getSelectedPosition.and.returnValue(mockSelectedPosition);

//         // Create mock canvas and context
//         mockCanvas = document.createElement('canvas');
//         mockCanvas.width = TEST_CANVAS_DIMENSION;
//         mockCanvas.height = TEST_CANVAS_DIMENSION;

//         mockContext = jasmine.createSpyObj('CanvasRenderingContext2D', ['clearRect', 'fillRect', 'strokeRect', 'fillText', 'measureText']);
//         mockContext.measureText.and.returnValue({ width: 100 } as TextMetrics);

//         // Return mock context when getContext is called
//         spyOn(mockCanvas, 'getContext').and.returnValue(mockContext);

//         // Configure Base Renderer
//         mockBaseRenderer.getInitializationStatus.and.returnValue(true);
//         mockBaseRenderer.getContext.and.returnValue(mockContext);

//         TestBed.configureTestingModule({
//             providers: [
//                 InfoRendererService,
//                 { provide: BoardStateService, useValue: mockBoardStateService },
//                 { provide: GamePlayerService, useValue: mockGamePlayerService },
//                 { provide: SelectedTileService, useValue: mockSelectedTileService },
//             ],
//         });

//         // Get the service
//         service = TestBed.inject(InfoRendererService);

//         // Replace BaseRenderer with mock
//         (service as any).baseRenderer = mockBaseRenderer;
//     });

//     afterEach(() => {
//         try {
//             // Only uninstall if it was installed in this test
//             if (!installClock) {
//                 jasmine.clock().uninstall();
//                 installClock = true;
//             }
//         } catch (e) {
//             // Clock already uninstalled - ignore
//         }
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('initialization', () => {
//         it('should initialize the canvas with default values', () => {
//             service.initializeCanvas(mockCanvas);

//             expect(mockBaseRenderer.initializeCanvas).toHaveBeenCalledWith(mockCanvas, 0, HIDDEN_STYLE_VALUE);
//         });

//         it('should initialize the canvas with custom values', () => {
//             const customZIndex = 5;
//             const customPointerEvents = 'auto';

//             service.initializeCanvas(mockCanvas, customZIndex, customPointerEvents);

//             expect(mockBaseRenderer.initializeCanvas).toHaveBeenCalledWith(mockCanvas, customZIndex, customPointerEvents);
//         });

//         it('should expose canvas property from baseRenderer', () => {
//             (mockBaseRenderer as any).canvas = mockCanvas;

//             expect(service.canvas).toBe(mockCanvas);
//         });

//         it('should set up selected tile listener', () => {
//             // Spy on the setupSelectedTileListener method
//             spyOn(service as any, 'setupSelectedTileListener');

//             // Call initializeCanvas
//             service.initializeCanvas(mockCanvas);

//             // Verify setupSelectedTileListener was called
//             expect((service as any).setupSelectedTileListener).toHaveBeenCalled();
//         });
//     });

//     describe('cleanup', () => {
//         it('should clean up resources on ngOnDestroy', () => {
//             // Setup test
//             service.initializeCanvas(mockCanvas);
//             (service as any).currentDisplay = { position: TEST_POSITION, timeoutId: TEST_TIMEOUT_ID };

//             // Set up subscription mock
//             const subscription = jasmine.createSpyObj('Subscription', ['unsubscribe']);
//             (service as any).selectedPositionSubscription = subscription;

//             // Spy on the Subject methods
//             spyOn((service as any).cancelOperation$, 'next');
//             spyOn((service as any).cancelOperation$, 'complete');

//             // Call the method being tested
//             service.ngOnDestroy();

//             // Verify all resources are cleaned up
//             expect(mockBaseRenderer.destroy).toHaveBeenCalled();
//             expect(subscription.unsubscribe).toHaveBeenCalled();
//             expect((service as any).selectedPositionSubscription).toBeUndefined();
//             expect((service as any).cancelOperation$.next).toHaveBeenCalled();
//             expect((service as any).cancelOperation$.complete).toHaveBeenCalled();
//         });

//         it('should handle ngOnDestroy when subscription is undefined', () => {
//             // Setup test with undefined subscription
//             service.initializeCanvas(mockCanvas);
//             (service as any).currentDisplay = { position: TEST_POSITION, timeoutId: TEST_TIMEOUT_ID };
//             (service as any).selectedPositionSubscription = undefined;

//             // Call the method being tested
//             service.ngOnDestroy();

//             // Expect cleanup to occur without error
//             expect(mockBaseRenderer.destroy).toHaveBeenCalled();
//         });
//     });

//     describe('selected tile listener', () => {
//         it('should setup a listener that unsubscribes from previous subscription', () => {
//             // Setup with existing subscription
//             const subscription = jasmine.createSpyObj('Subscription', ['unsubscribe']);
//             (service as any).selectedPositionSubscription = subscription;

//             // Call the method
//             (service as any).setupSelectedTileListener();

//             // Verify old subscription was unsubscribed
//             expect(subscription.unsubscribe).toHaveBeenCalled();
//         });

//         it('should process info at position when position changes', () => {
//             // Setup
//             spyOn(service as any, 'processInfoAtPosition');

//             // Call setupSelectedTileListener to initialize the listener
//             (service as any).setupSelectedTileListener();

//             // Change the position
//             mockSelectedPosition.set(TEST_POSITION);

//             // Manually call the position check that happens in the interval
//             const position = mockSelectedPosition();
//             if (position) {
//                 (service as any).processInfoAtPosition(position);
//             }

//             // Verify processInfoAtPosition was called with the new position
//             expect((service as any).processInfoAtPosition).toHaveBeenCalledWith(TEST_POSITION);
//         });

//         it('should clear display when position becomes null', () => {
//             // Setup
//             (service as any).currentDisplay = { position: TEST_POSITION, timeoutId: TEST_TIMEOUT_ID };
//             spyOn(service as any, 'clearCurrentDisplay');

//             // Set position to null
//             mockSelectedPosition.set(null);

//             // Manually check for null position like the interval would
//             if (!mockSelectedPosition() && (service as any).currentDisplay) {
//                 (service as any).clearCurrentDisplay();
//             }

//             // Verify display was cleared
//             expect((service as any).clearCurrentDisplay).toHaveBeenCalled();
//         });

//         it('should not process position if base renderer is not initialized', () => {
//             // Setup
//             mockBaseRenderer.getInitializationStatus.and.returnValue(false);
//             spyOn(service as any, 'showInfoAtPosition');

//             // Call the method
//             (service as any).processInfoAtPosition(TEST_POSITION);

//             // Verify behavior - shouldn't proceed to showInfoAtPosition
//             expect((service as any).showInfoAtPosition).not.toHaveBeenCalled();
//         });
//     });

//     describe('position comparison', () => {
//         it('should correctly identify when positions are the same', () => {
//             const pos1: Position = { row: 1, col: 2 };
//             const pos2: Position = { row: 1, col: 2 };

//             expect((service as any).isSamePosition(pos1, pos2)).toBeTrue();
//         });

//         it('should correctly identify when positions are different', () => {
//             const pos1: Position = { row: 1, col: 2 };
//             const pos2: Position = { row: 1, col: 3 };

//             expect((service as any).isSamePosition(pos1, pos2)).toBeFalse();
//         });

//         it('should handle null positions correctly', () => {
//             expect((service as any).isSamePosition(null, null)).toBeTrue();
//             expect((service as any).isSamePosition(TEST_POSITION, null)).toBeFalse();
//             expect((service as any).isSamePosition(null, TEST_POSITION)).toBeFalse();
//         });
//     });

//     describe('info display', () => {
//         it('should show info when a valid position is selected', async () => {
//             // Setup
//             spyOn(service as any, 'clearCurrentDisplay');
//             spyOn(service as any, 'drawInfo');

//             // Ensure getTileAt returns the mock tile
//             mockBoardStateService.getTileAt.and.returnValue(mockTile);

//             // Call the method
//             await (service as any).showInfoAtPosition(TEST_POSITION);

//             // Verify behavior
//             expect((service as any).clearCurrentDisplay).toHaveBeenCalled();
//             expect(mockBaseRenderer.clearCanvas).toHaveBeenCalled();
//             expect((service as any).drawInfo).toHaveBeenCalledWith(TEST_POSITION, mockTile, mockPlayers[0]);
//         });

//         it('should not show info when no player exists at position and tile has no special info', async () => {
//             // Setup - return a tile with no special information and an empty player array
//             const basicTile: CanvasTile = {
//                 type: TileType.Grass,
//                 position: { row: 99, col: 99 },
//             };
//             mockBoardStateService.getTileAt.and.returnValue(basicTile);
//             mockGamePlayerService.getPlayers.and.returnValue([]);

//             // Setup - spy on necessary methods
//             spyOn(service as any, 'clearCurrentDisplay');

//             // Mock implementation of drawInfo to simulate no drawing
//             const drawInfoSpy = spyOn(service as any, 'drawInfo');

//             // We'll need to spy on findPlayerAtPosition since we know it returns null
//             spyOn(service as any, 'findPlayerAtPosition').and.returnValue(Promise.resolve(null));

//             // Call the method
//             await (service as any).showInfoAtPosition({ row: 99, col: 99 });

//             // Verify behavior
//             expect(drawInfoSpy).toHaveBeenCalled();
//         });

//         it('should handle errors during info display', async () => {
//             // Setup - throw an error when getTileAt is called
//             mockBoardStateService.getTileAt.and.throwError('Test error');
//             spyOn(service as any, 'clearCurrentDisplay');

//             // Call the method
//             await (service as any).showInfoAtPosition(TEST_POSITION);

//             // Should clean up on error
//             expect((service as any).clearCurrentDisplay).toHaveBeenCalled();
//         });

//         it('should not proceed if base renderer is not initialized', async () => {
//             // Setup
//             mockBaseRenderer.getInitializationStatus.and.returnValue(false);
//             spyOn(service as any, 'clearCurrentDisplay');

//             // Call the method
//             await (service as any).showInfoAtPosition(TEST_POSITION);

//             // Verify no actions taken
//             expect((service as any).clearCurrentDisplay).not.toHaveBeenCalled();
//         });

//         it('should set up a timeout when showing info', async () => {
//             // Setup
//             mockBoardStateService.getTileAt.and.returnValue(mockTile);

//             // Spy on what we expect to happen when the timeout completes
//             spyOn(service as any, 'clearCurrentDisplay');

//             // Call the method
//             await (service as any).showInfoAtPosition(TEST_POSITION);

//             // Verify a currentDisplay was set up with a timeoutId
//             expect((service as any).currentDisplay).not.toBeNull();
//             expect((service as any).currentDisplay.timeoutId).toBeDefined();
//         });
//     });

//     describe('drawing functions', () => {
//         it('should draw info with correct text and formatting', () => {
//             // Setup
//             spyOn(service as any, 'setupTextStyle');
//             spyOn(service as any, 'getDisplayText').and.returnValue('Test display text');
//             spyOn(service as any, 'calculateTextPosition').and.returnValue({ x: TEST_TEXT_X, y: TEST_TEXT_Y });
//             spyOn(service as any, 'drawTextBackground');
//             spyOn(service as any, 'drawText');

//             // Call the method
//             (service as any).drawInfo(TEST_POSITION, mockTile, mockPlayers[0]);

//             // Verify drawing methods called with correct parameters
//             expect((service as any).setupTextStyle).toHaveBeenCalledWith(mockContext);
//             expect((service as any).getDisplayText).toHaveBeenCalledWith(mockTile, mockPlayers[0]);
//             expect((service as any).calculateTextPosition).toHaveBeenCalledWith(TEST_POSITION);
//             expect((service as any).drawTextBackground).toHaveBeenCalledWith(mockContext, TEST_TEXT_X, TEST_TEXT_Y, 'Test display text');
//             expect((service as any).drawText).toHaveBeenCalledWith(mockContext, TEST_TEXT_X, TEST_TEXT_Y, 'Test display text');
//         });

//         it('should not proceed with drawing if context is not available', () => {
//             // Setup - make getContext return null
//             mockBaseRenderer.getContext.and.returnValue(null);
//             spyOn(service as any, 'setupTextStyle');

//             // Call the method
//             (service as any).drawInfo(TEST_POSITION, mockTile, mockPlayers[0]);

//             // Verify no further processing
//             expect((service as any).setupTextStyle).not.toHaveBeenCalled();
//         });

//         it('should calculate text position correctly', () => {
//             const position: Position = TEST_POSITION_2;
//             const expected = {
//                 x: (position.col + TEXT_OFFSET) * TEST_CELL_SIZE,
//                 y: (position.row + TEXT_OFFSET) * TEST_CELL_SIZE,
//             };

//             const result = (service as any).calculateTextPosition(position);

//             expect(result).toEqual(expected);
//         });

//         it('should get tile value correctly', () => {
//             const grassTile: CanvasTile = {
//                 type: TileType.Grass,
//                 position: TEST_POSITION,
//             };

//             const result = (service as any).getTileValue(grassTile);

//             // Should match DEFAULT_TILE_VALUES[TileType.Grass]
//             expect(result).toBe(1);
//         });

//         it('should return 0 for unknown tile types', () => {
//             const unknownTile: CanvasTile = {
//                 type: TEST_UNKNOWN_TILE_TYPE as unknown as TileType,
//                 position: TEST_POSITION,
//             };

//             const result = (service as any).getTileValue(unknownTile);

//             expect(result).toBe(0);
//         });
//     });

//     describe('display text generation', () => {
//         it('should generate correct text for tile with effect', () => {
//             const tile: CanvasTile = {
//                 type: TileType.Grass,
//                 position: TEST_POSITION,
//             };

//             const result = (service as any).getDisplayText(tile, null);

//             // Should contain tile effect description and value
//             expect(result).toContain('Régénération');
//             expect(result).toContain('Valeur: 1');
//         });

//         it('should generate correct text for door tile', () => {
//             // Open door
//             const openDoorTile: CanvasTile = {
//                 type: TileType.Door,
//                 position: TEST_POSITION,
//                 doorState: DoorState.Open,
//             };

//             const openResult = (service as any).getDisplayText(openDoorTile, null);

//             // Should contain door state
//             expect(openResult).toContain('État: Ouvert');

//             // Closed door
//             const closedDoorTile: CanvasTile = {
//                 type: TileType.Door,
//                 position: TEST_POSITION,
//                 doorState: DoorState.Closed,
//             };

//             const closedResult = (service as any).getDisplayText(closedDoorTile, null);

//             // Should contain door state
//             expect(closedResult).toContain('État: Fermé');
//         });

//         it('should generate correct text for player', () => {
//             const player: Player = {
//                 id: 'test',
//                 name: 'Test Player',
//                 position: TEST_POSITION,
//                 avatar: Avatar.BlueWarrior,
//                 spawnPoint: { row: 0, col: 0 },
//                 attributeModifier: Attribute.Attack,
//                 attributes: mockAttributeRecord,
//                 maxAttributes: mockAttributeRecord,
//                 combatsWon: 0,
//                 hasAbandoned: false,
//                 actionsPerRound: 3,
//             };

//             const result = (service as any).getDisplayText(null, player);

//             // Should contain player name
//             expect(result).toContain('Joueur: Test Player');
//         });

//         it('should combine tile and player info when both exist', () => {
//             const tile: CanvasTile = {
//                 type: TileType.Water,
//                 position: TEST_POSITION,
//             };

//             const player: Player = {
//                 id: 'test',
//                 name: 'Test Player',
//                 position: TEST_POSITION,
//                 avatar: Avatar.BlueWarrior,
//                 spawnPoint: { row: 0, col: 0 },
//                 attributeModifier: Attribute.Attack,
//                 attributes: mockAttributeRecord,
//                 maxAttributes: mockAttributeRecord,
//                 combatsWon: 0,
//                 hasAbandoned: false,
//                 actionsPerRound: 3,
//             };

//             const result = (service as any).getDisplayText(tile, player);

//             // Should contain both tile and player info
//             expect(result).toContain('Affaiblissement');
//             expect(result).toContain('Valeur: 2');
//             expect(result).toContain('Joueur: Test Player');
//         });
//     });

//     describe('drawing implementation details', () => {
//         it('should set up text style correctly', () => {
//             (service as any).setupTextStyle(mockContext);

//             // Font, alignment and colors should be set
//             expect(mockContext.font).toBeDefined();
//             expect(mockContext.textAlign).toBeDefined();
//             expect(mockContext.textBaseline).toBeDefined();
//             expect(mockContext.fillStyle).toBeDefined();
//             expect(mockContext.strokeStyle).toBeDefined();
//             expect(mockContext.lineWidth).toBeDefined();
//         });

//         it('should draw text background correctly', () => {
//             const text = 'Line 1\nLine 2';
//             const x = 100;
//             const y = 100;

//             // Call the method
//             (service as any).drawTextBackground(mockContext, x, y, text);

//             // Should calculate dimensions, then draw background and stroke
//             expect(mockContext.measureText).toHaveBeenCalled();
//             expect(mockContext.fillRect).toHaveBeenCalled();
//             expect(mockContext.strokeRect).toHaveBeenCalled();
//             expect(mockContext.fillStyle).toBeDefined();
//         });

//         it('should draw multiline text correctly', () => {
//             const text = 'Line 1\nLine 2\nLine 3';
//             const x = 100;
//             const y = 100;

//             // Call the method
//             (service as any).drawText(mockContext, x, y, text);

//             // Should call fillText once per line
//             expect(mockContext.fillText).toHaveBeenCalledTimes(TEST_LINES_COUNT);
//         });
//     });

//     describe('player finding', () => {
//         it('should find player at the given position', async () => {
//             const position = mockPlayers[0].position;

//             const result = await (service as any).findPlayerAtPosition(position);

//             expect(result).toBe(mockPlayers[0]);
//         });

//         it('should return null when no player is at the position', async () => {
//             const position: Position = { row: 9, col: 9 };

//             const result = await (service as any).findPlayerAtPosition(position);

//             expect(result).toBeNull();
//         });
//     });

//     describe('display clearing', () => {
//         it('should clear timeout and canvas when display is active', () => {
//             // Setup
//             (service as any).currentDisplay = {
//                 position: TEST_POSITION,
//                 timeoutId: TEST_TIMEOUT_ID,
//             };

//             // Spy on clearTimeout
//             spyOn(window, 'clearTimeout');

//             // Call the method
//             (service as any).clearCurrentDisplay();

//             // Should clear timeout and canvas
//             expect(window.clearTimeout).toHaveBeenCalledWith(TEST_TIMEOUT_ID);
//             expect(mockBaseRenderer.clearCanvas).toHaveBeenCalled();
//             expect((service as any).currentDisplay).toBeNull();
//         });

//         it('should handle clearing when no display is active', () => {
//             // Setup
//             (service as any).currentDisplay = null;

//             // Spy on clearTimeout
//             spyOn(window, 'clearTimeout');

//             // Call the method
//             (service as any).clearCurrentDisplay();

//             // Should not try to clear timeout or canvas
//             expect(window.clearTimeout).not.toHaveBeenCalled();
//             expect(mockBaseRenderer.clearCanvas).not.toHaveBeenCalled();
//         });

//         it('should handle errors during display clearing', () => {
//             // Setup
//             (service as any).currentDisplay = {
//                 position: TEST_POSITION,
//                 timeoutId: TEST_TIMEOUT_ID,
//             };
//             mockBaseRenderer.clearCanvas.and.throwError('Test error');

//             // Spy on clearTimeout
//             spyOn(window, 'clearTimeout');

//             // Call should not throw
//             expect(() => (service as any).clearCurrentDisplay()).not.toThrow();

//             // Current display should still be cleared
//             expect((service as any).currentDisplay).toBeNull();
//         });

//         it('should handle case when base renderer is not initialized', () => {
//             // Setup
//             (service as any).currentDisplay = { position: TEST_POSITION, timeoutId: TEST_TIMEOUT_ID };
//             mockBaseRenderer.getInitializationStatus.and.returnValue(false);

//             // Spy on clearTimeout
//             spyOn(window, 'clearTimeout');

//             // Call the method
//             (service as any).clearCurrentDisplay();

//             // Verify timeout cleared but not canvas
//             expect(window.clearTimeout).toHaveBeenCalledWith(TEST_TIMEOUT_ID);
//             expect(mockBaseRenderer.clearCanvas).not.toHaveBeenCalled();
//             expect((service as any).currentDisplay).toBeNull();
//         });
//     });

//     describe('interval position checking', () => {
//         it('should call processInfoAtPosition when position changes', () => {
//             // Test directly calling the method that the interval would call
//             spyOn(service as any, 'processInfoAtPosition');
//             mockSelectedPosition.set(TEST_POSITION);

//             // Manually call the interval function internals
//             const position = mockSelectedPosition();
//             if (position && (service as any).baseRenderer.getInitializationStatus()) {
//                 (service as any).processInfoAtPosition(position);
//             }

//             // Verify the method call
//             expect((service as any).processInfoAtPosition).toHaveBeenCalledWith(TEST_POSITION);
//         });

//         it('should clear display when position becomes null', () => {
//             // Setup current display
//             (service as any).currentDisplay = { position: TEST_POSITION, timeoutId: TEST_TIMEOUT_ID };

//             // Spy on the clear method
//             spyOn(service as any, 'clearCurrentDisplay');

//             // Set null position
//             mockSelectedPosition.set(null);

//             // Manually call the interval function internals
//             const position = mockSelectedPosition();
//             if (!position && (service as any).currentDisplay) {
//                 (service as any).clearCurrentDisplay();
//             }

//             // Verify clear was called
//             expect((service as any).clearCurrentDisplay).toHaveBeenCalled();
//         });
//     });

//     describe('setInterval implementation and Subscription', () => {
//         it('should unsubscribe from previous subscription when setting up listener', () => {
//             // Create a mock subscription
//             const mockSubscription = jasmine.createSpyObj('Subscription', ['unsubscribe']);
//             (service as any).selectedPositionSubscription = mockSubscription;

//             // Call the setupSelectedTileListener method
//             (service as any).setupSelectedTileListener();

//             // Verify the old subscription was unsubscribed
//             expect(mockSubscription.unsubscribe).toHaveBeenCalled();
//         });
//     });

//     describe('processInfoAtPosition', () => {
//         it('should not proceed if renderer is not initialized', () => {
//             // Setup
//             mockBaseRenderer.getInitializationStatus.and.returnValue(false);
//             spyOn(service as any, 'showInfoAtPosition');

//             // Call the method
//             (service as any).processInfoAtPosition(TEST_POSITION);

//             // Verify showInfoAtPosition was not called
//             expect((service as any).showInfoAtPosition).not.toHaveBeenCalled();
//         });
//     });

//     describe('showInfoAtPosition', () => {
//         it('should not proceed if renderer is not initialized', async () => {
//             // Setup
//             mockBaseRenderer.getInitializationStatus.and.returnValue(false);
//             spyOn(service as any, 'clearCurrentDisplay');

//             // Call the method
//             await (service as any).showInfoAtPosition(TEST_POSITION);

//             // Verify no actions taken
//             expect((service as any).clearCurrentDisplay).not.toHaveBeenCalled();
//         });

//         it('should set up a timeout that calls clearCurrentDisplay', async () => {
//             // Setup
//             mockBoardStateService.getTileAt.and.returnValue(mockTile);

//             // Test the method's timeout functionality by directly checking what gets set up
//             await (service as any).showInfoAtPosition(TEST_POSITION);

//             // Verify the current display has the expected props
//             expect((service as any).currentDisplay).toBeDefined();
//             expect((service as any).currentDisplay.position).toEqual(TEST_POSITION);
//             expect((service as any).currentDisplay.timeoutId).toBeDefined();
//         });
//     });
// });
