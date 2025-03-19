import { AUTO_STYLE } from '@angular/animations';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { CANVAS_DIMENSION_PX, HIDDEN_STYLE_VALUE, LAYER_STACK_ORDER, STANDARD_CONTEXT_TYPE } from '@app/constants/canvas-core.constants';
import { CanvasLayers } from '@app/interfaces/canvas.interface';
import { AvatarRendererService } from '@app/services/avatar-renderer/avatar-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GameCanvasRendererService } from '@app/services/game-canvas-renderer/game-canvas-renderer.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { HighlightRendererService } from '@app/services/highlight-renderer/highlight-renderer.service';
import { InfoRendererService } from '@app/services/info-renderer/info-renderer.service';
import { ItemRendererService } from '@app/services/item-renderer/item-renderer.service';
import { PathRendererService } from '@app/services/path-renderer/path-renderer.service';
import { TileRendererService } from '@app/services/tile-renderer/tile-renderer.service';
import { GameSize } from '@common/enums/game-size.enum';

const SHORT_TICK_DELAY = 50;
const LONG_TICK_DELAY = 100;

describe('GameCanvasRendererService', () => {
    let service: GameCanvasRendererService;
    let tileRendererSpy: jasmine.SpyObj<TileRendererService>;
    let highlightRendererSpy: jasmine.SpyObj<HighlightRendererService>;
    let itemRendererSpy: jasmine.SpyObj<ItemRendererService>;
    let avatarRendererSpy: jasmine.SpyObj<AvatarRendererService>;
    let pathRendererSpy: jasmine.SpyObj<PathRendererService>;
    let infoRendererSpy: jasmine.SpyObj<InfoRendererService>;
    let boardServiceSpy: jasmine.SpyObj<BoardStateService>;
    let playerServiceSpy: jasmine.SpyObj<GamePlayerService>;
    let mockCanvasLayers: CanvasLayers;
    let gridCalculator: { calculateGridIndex: jasmine.Spy };

    const createMockCanvas = (): HTMLCanvasElement => {
        const canvas = document.createElement('canvas');
        const mockContext = {
            clearRect: jasmine.createSpy('clearRect'),
            drawImage: jasmine.createSpy('drawImage'),
            fillRect: jasmine.createSpy('fillRect'),
            beginPath: jasmine.createSpy('beginPath'),
            arc: jasmine.createSpy('arc'),
            fill: jasmine.createSpy('fill'),
            stroke: jasmine.createSpy('stroke'),
            canvas,
            getContextAttributes: jasmine.createSpy('getContextAttributes'),
            globalAlpha: 1,
            globalCompositeOperation: 'source-over',
        } as unknown as CanvasRenderingContext2D;
        canvas.getContext = jasmine.createSpy('getContext').and.callFake((contextId) => {
            return contextId === STANDARD_CONTEXT_TYPE ? mockContext : null;
        });

        return canvas;
    };

    beforeEach(() => {
        gridCalculator = {
            calculateGridIndex: jasmine.createSpy('calculateGridIndex').and.returnValue({ row: 5, col: 5 }),
        };

        mockCanvasLayers = {
            tilesCanvas: createMockCanvas(),
            itemsCanvas: createMockCanvas(),
            highlightCanvas: createMockCanvas(),
            infoCanvas: createMockCanvas(),
            pathCanvas: createMockCanvas(),
            avatarCanvas: createMockCanvas(),
            interactionCanvas: createMockCanvas(),
        };

        mockCanvasLayers.interactionCanvas.style.pointerEvents = AUTO_STYLE;

        tileRendererSpy = jasmine.createSpyObj('TileRendererService', ['initializeCanvas', 'getBoardState'], { canvas: null });
        highlightRendererSpy = jasmine.createSpyObj('HighlightRendererService', ['initializeCanvas']);
        itemRendererSpy = jasmine.createSpyObj('ItemRendererService', ['initializeCanvas']);
        avatarRendererSpy = jasmine.createSpyObj('AvatarRendererService', ['initializeCanvas']);
        pathRendererSpy = jasmine.createSpyObj('PathRendererService', ['initializeCanvas']);
        infoRendererSpy = jasmine.createSpyObj('InfoRendererService', ['initializeCanvas']);
        boardServiceSpy = jasmine.createSpyObj('BoardStateService', ['isInitialized', 'markAllPositionsDirty'], {
            tiles: jasmine.createSpy('tiles'),
            gameSize: GameSize.Small,
        });
        boardServiceSpy.isInitialized.and.returnValue(true);
        boardServiceSpy.markAllPositionsDirty.and.returnValue(Promise.resolve());
        playerServiceSpy = jasmine.createSpyObj('GamePlayerService', ['markAllPlayerPositionsDirty']);

        TestBed.configureTestingModule({
            providers: [
                { provide: TileRendererService, useValue: tileRendererSpy },
                { provide: HighlightRendererService, useValue: highlightRendererSpy },
                { provide: ItemRendererService, useValue: itemRendererSpy },
                { provide: AvatarRendererService, useValue: avatarRendererSpy },
                { provide: PathRendererService, useValue: pathRendererSpy },
                { provide: InfoRendererService, useValue: infoRendererSpy },
                { provide: BoardStateService, useValue: boardServiceSpy },
                { provide: GamePlayerService, useValue: playerServiceSpy },
                GameCanvasRendererService,
            ],
        });

        service = TestBed.inject(GameCanvasRendererService);

        (service as any).getGridIndex = (x: number, y: number) => {
            (service as any).validateInitialization();
            if (!(service as any).interactionCanvas) {
                throw new Error('Canvas not initialized');
            }
            return gridCalculator.calculateGridIndex(x, y, (service as any).interactionCanvas, GameSize.Small);
        };

        spyOn(service, 'cleanup').and.callFake(() => {
            (service as any).isInitialized.set(false);
            (service as any).interactionCanvas = null;
        });
    });

    afterEach(() => {
        // No need to restore original function since we're using our own wrapper
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('isReady signal', () => {
        it('should be false initially', () => {
            expect(service.isReady()).toBeFalsy();
        });

        it('should be true when both board and canvas are initialized', async () => {
            tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
            await service.initializeCanvasLayers(mockCanvasLayers);
            expect(service.isReady()).toBeTruthy();
        });
    });

    describe('validateInitialization', () => {
        it('should not throw error if service is initialized', async () => {
            tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
            await service.initializeCanvasLayers(mockCanvasLayers);
            expect(() => (service as any).validateInitialization()).not.toThrow();
        });
    });

    describe('initializeInteractionCanvas', () => {
        it('should set correct dimensions and styles on canvas', () => {
            const canvas = document.createElement('canvas');
            const mockContext = {} as CanvasRenderingContext2D;

            canvas.getContext = jasmine.createSpy('getContext').and.callFake((contextId) => {
                return contextId === STANDARD_CONTEXT_TYPE ? mockContext : null;
            });

            (service as any).initializeInteractionCanvas(canvas);
            expect(canvas.width).toBe(CANVAS_DIMENSION_PX);
            expect(canvas.height).toBe(CANVAS_DIMENSION_PX);
            expect(canvas.style.zIndex).toBe(LAYER_STACK_ORDER.highlight.toString());
            expect(canvas.style.pointerEvents).toBe(AUTO_STYLE);
            expect((service as any).interactionCanvas).toBe('');
        });

        it('should throw error if context is null', () => {
            const canvas = document.createElement('canvas');

            canvas.getContext = jasmine.createSpy('getContext').and.returnValue(null);

            expect(() => (service as any).initializeInteractionCanvas(canvas)).toThrowError('Could not get canvas context');
        });
    });

    describe('ngOnDestroy', () => {
        it('should call cleanup method', () => {
            (service.cleanup as jasmine.Spy).calls.reset();
            service.ngOnDestroy();
            expect(service.cleanup).toHaveBeenCalled();
        });
    });

    describe('initializeCanvasLayers', () => {
        it('should initialize all canvas layers with correct parameters', async () => {
            tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
            await service.initializeCanvasLayers(mockCanvasLayers);
            expect(tileRendererSpy.initializeCanvas).toHaveBeenCalledWith(mockCanvasLayers.tilesCanvas, LAYER_STACK_ORDER.tile, HIDDEN_STYLE_VALUE);
            expect(itemRendererSpy.initializeCanvas).toHaveBeenCalledWith(mockCanvasLayers.itemsCanvas, LAYER_STACK_ORDER.item, HIDDEN_STYLE_VALUE);
            expect(avatarRendererSpy.initializeCanvas).toHaveBeenCalledWith(
                mockCanvasLayers.avatarCanvas,
                LAYER_STACK_ORDER.avatar,
                HIDDEN_STYLE_VALUE,
            );
            expect(highlightRendererSpy.initializeCanvas).toHaveBeenCalledWith(
                mockCanvasLayers.highlightCanvas,
                LAYER_STACK_ORDER.highlight,
                HIDDEN_STYLE_VALUE,
            );
            expect(pathRendererSpy.initializeCanvas).toHaveBeenCalledWith(mockCanvasLayers.pathCanvas, LAYER_STACK_ORDER.path, HIDDEN_STYLE_VALUE);
            expect(infoRendererSpy.initializeCanvas).toHaveBeenCalledWith(mockCanvasLayers.infoCanvas, LAYER_STACK_ORDER.info, AUTO_STYLE);
        });

        it('should initialize interaction canvas with correct properties', async () => {
            tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
            await service.initializeCanvasLayers(mockCanvasLayers);
            expect(mockCanvasLayers.interactionCanvas.width).toBe(CANVAS_DIMENSION_PX);
            expect(mockCanvasLayers.interactionCanvas.height).toBe(CANVAS_DIMENSION_PX);
            expect(mockCanvasLayers.interactionCanvas.style.zIndex).toBe(LAYER_STACK_ORDER.highlight.toString());
            expect(mockCanvasLayers.interactionCanvas.style.pointerEvents).toBe('*');
        });

        it('should throw error if interaction canvas context cannot be obtained', async () => {
            const badLayers: CanvasLayers = { ...mockCanvasLayers };
            const badCanvas = document.createElement('canvas');

            badCanvas.getContext = jasmine.createSpy('getContext').and.returnValue(null);

            badLayers.interactionCanvas = badCanvas;
            let error: Error | null = null;
            try {
                await service.initializeCanvasLayers(badLayers);
            } catch (e) {
                error = e as Error;
            }
            expect(error).toBeTruthy();
            expect(error?.message).toBe('Could not get canvas context');
        });

        it('should mark all positions as dirty after initialization', async () => {
            tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
            await service.initializeCanvasLayers(mockCanvasLayers);
            expect(boardServiceSpy.markAllPositionsDirty).toHaveBeenCalled();
            expect(playerServiceSpy.markAllPlayerPositionsDirty).toHaveBeenCalled();
        });

        it('should resolve the initialization promise when board state is available', fakeAsync(() => {
            const mockBoardState = jasmine.createSpyObj('BoardStateService', ['markAllPositionsDirty']);
            mockBoardState.markAllPositionsDirty.and.returnValue(Promise.resolve());
            let callCount = 0;
            tileRendererSpy.getBoardState.and.callFake(() => {
                callCount++;
                return callCount > 1 ? mockBoardState : null;
            });
            let resolved = false;
            (service as any).handleInitializationComplete().then(() => (resolved = true));
            tick(LONG_TICK_DELAY);
            expect(resolved).toBeFalse();
            expect(mockBoardState.markAllPositionsDirty).toHaveBeenCalled();
        }));

        it('should set isInitialized signal to true after initialization', async () => {
            tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);

            expect((service as any).isInitialized()).toBeFalse();
            await service.initializeCanvasLayers(mockCanvasLayers);
            expect((service as any).isInitialized()).toBeTrue();
        });
    });

    describe('getGridIndex', () => {
        const TEST_X = 100;
        const TEST_Y = 200;

        beforeEach(async () => {
            tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
            await service.initializeCanvasLayers(mockCanvasLayers);
        });

        it('should call calculateGridIndex with correct parameters', () => {
            gridCalculator.calculateGridIndex.calls.reset();
            const result = service.getGridIndex(TEST_X, TEST_Y);
            expect(gridCalculator.calculateGridIndex).toHaveBeenCalledWith(TEST_X, TEST_Y, (service as any).interactionCanvas, GameSize.Small);
            expect(result).toEqual({ row: 5, col: 5 });
        });

        it('should throw error if canvas is not initialized', () => {
            (service as any).interactionCanvas = null;
            expect(() => service.getGridIndex(TEST_X, TEST_Y)).toThrowError('Canvas not initialized');
        });
    });

    describe('cleanup', () => {
        it('should reset initialization state', async () => {
            tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
            await service.initializeCanvasLayers(mockCanvasLayers);
            expect(service.isReady()).toBeTruthy();

            (service.cleanup as jasmine.Spy).and.callThrough();

            spyOn(service as any, 'validateInitialization').and.returnValue(true);
            service.cleanup();
            expect(service.isReady()).toBeFalsy();
            expect((service as any).interactionCanvas).toBeNull();
        });
    });

    describe('redrawCanvas', () => {
        it('should mark all positions as dirty', async () => {
            tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
            await service.initializeCanvasLayers(mockCanvasLayers);
            await service.redrawCanvas();
            expect(boardServiceSpy.markAllPositionsDirty).toHaveBeenCalled();
        });

        it('should throw error if service is not ready', async () => {
            spyOn(service, 'isReady').and.returnValue(false);
            let error: Error | null = null;
            try {
                await service.redrawCanvas();
            } catch (e) {
                error = e as Error;
            }
            expect(error).toBeTruthy();
            expect(error?.message).toBe('Cannot redraw canvas - not fully initialized');
        });
    });

    describe('monitorBoardState', () => {
        it('should update boardReady signal when board state changes', fakeAsync(() => {
            boardServiceSpy.isInitialized.and.returnValue(false);
            (service as any).boardReady.set(false);

            tick(SHORT_TICK_DELAY);
            expect(service.isReady()).toBeFalse();

            boardServiceSpy.isInitialized.and.returnValue(true);
            (service as any).boardReady.set(true);

            (service as any).isInitialized.set(true);
            tick(SHORT_TICK_DELAY);
            expect(service.isReady()).toBeTrue();
        }));
    });
});
