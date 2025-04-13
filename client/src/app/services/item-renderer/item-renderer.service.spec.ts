/* eslint-disable @typescript-eslint/no-magic-numbers */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { BufferRenderResult, GridImageReference, RenderableItem } from '@app/interfaces/game/renderer.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { ItemType } from '@common/enums/item.enum';
import { ItemRendererService } from './item-renderer.service';

fdescribe('ItemRendererService', () => {
    let service: ItemRendererService;
    let boardServiceMock: jasmine.SpyObj<BoardStateService>;
    let baseRendererMock: jasmine.SpyObj<BaseRenderer>;
    let flushItemViewBufferSpy: jasmine.Spy;

    const createMockItem = (row: number, col: number, type: ItemType = ItemType.Potion): CanvasItem => ({
        id: `item-${row}-${col}`,
        position: { row, col },
        type,
    });

    const createMockImage = (): HTMLImageElement => {
        const img = new Image();
        return img;
    };

    beforeEach(() => {
        // Create the BoardStateService mock with methods
        boardServiceMock = jasmine.createSpyObj('BoardStateService', ['findItemAtPosition', 'getStateOrDefault']);

        // Create a dirtyItems property with both function call behavior and a set method
        const dirtyItemsSet = new Set<any>();
        const dirtyItemsSpy = jasmine.createSpy('dirtyItems').and.returnValue(dirtyItemsSet);

        // Add the dirtyItems property using Object.defineProperty to make it configurable
        Object.defineProperty(boardServiceMock, 'dirtyItems', {
            get: () => dirtyItemsSpy,
            configurable: true,
        });

        // Add the set method to the dirtyItems spy
        (boardServiceMock.dirtyItems as any).set = jasmine.createSpy('set');

        baseRendererMock = jasmine.createSpyObj('BaseRenderer', [
            'validateInitialization',
            'validatePosition',
            'getCachedImage',
            'setCachedImage',
            'loadImage',
            'drawImageAtPosition',
            'clearCellAtPosition',
            'getContext',
            'isImageCached',
            'initializeCanvas',
            'canvas',
        ]);

        TestBed.configureTestingModule({
            providers: [ItemRendererService, { provide: BoardStateService, useValue: boardServiceMock }],
        });

        service = TestBed.inject(ItemRendererService);

        // Replace the baseRenderer with our mock using Object.defineProperty
        Object.defineProperty(service, 'baseRenderer', { value: baseRendererMock });

        // Spy on the private methods
        flushItemViewBufferSpy = spyOn<any>(service, 'flushItemViewBuffer').and.callThrough();
        spyOn<any>(service, 'extractBufferData').and.callThrough();
        spyOn<any>(service, 'preloadBufferedImages').and.callThrough();
        spyOn<any>(service, 'renderBufferedItems').and.callThrough();
        spyOn<any>(service, 'setupItemSubscriptions').and.callThrough();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('initializeCanvas', () => {
        it('should call baseRenderer.initializeCanvas with the provided parameters', () => {
            const mockCanvas = document.createElement('canvas');
            const zIndex = 5;
            const pointerEvents = 'none';

            service.initializeCanvas(mockCanvas, zIndex, pointerEvents);

            expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, zIndex, pointerEvents);
        });
    });

    describe('canvas getter', () => {
        it('should return baseRenderer.canvas', () => {
            const mockCanvas = document.createElement('canvas');
            Object.defineProperty(baseRendererMock, 'canvas', { get: () => mockCanvas });

            expect(service.canvas).toBe(mockCanvas);
        });
    });

    describe('updateItemView', () => {
        it('should add item to buffer and schedule flush if not already scheduled', fakeAsync(() => {
            const mockItem = createMockItem(1, 1);

            (service as any).updateItemView(mockItem, mockItem.position);

            // Check that item was added to buffer
            const buffer = Object.getOwnPropertyDescriptor(service, 'itemViewBuffer')?.value;
            expect(buffer.size).toBe(1);
            expect(buffer.get('1,1')).toBe(mockItem);

            // Check that flush was scheduled
            const timeout = Object.getOwnPropertyDescriptor(service, 'bufferFlushTimeout')?.value;
            expect(timeout).not.toBeNull();

            // Complete the scheduled timeout
            tick(50);

            // Check that flushItemViewBuffer was called
            expect(flushItemViewBufferSpy).toHaveBeenCalled();

            // Check that buffer was cleared
            expect(buffer.size).toBe(0);
        }));

        it('should add multiple items to buffer but only schedule one flush', fakeAsync(() => {
            const mockItem1 = createMockItem(1, 1);
            const mockItem2 = createMockItem(2, 2);

            (service as any).updateItemView(mockItem1, mockItem1.position);
            (service as any).updateItemView(mockItem2, mockItem2.position);

            // Check that items were added to buffer
            const buffer = Object.getOwnPropertyDescriptor(service, 'itemViewBuffer')?.value;
            expect(buffer.size).toBe(2);
            expect(buffer.get('1,1')).toBe(mockItem1);
            expect(buffer.get('2,2')).toBe(mockItem2);

            // Complete the scheduled timeout
            tick(50);

            // Check that flushItemViewBuffer was called once
            expect(flushItemViewBufferSpy).toHaveBeenCalledTimes(1);

            // Check that buffer was cleared
            expect(buffer.size).toBe(0);
        }));

        it('should not schedule a new flush if one is already pending', fakeAsync(() => {
            // Set a mock timeout value to simulate an existing timeout
            Object.defineProperty(service, 'bufferFlushTimeout', { value: 123, writable: true });

            const mockItem = createMockItem(1, 1);
            (service as any).updateItemView(mockItem, mockItem.position);

            // Verify setTimeout was not called (the setTimeout is within the if condition)
            expect(flushItemViewBufferSpy).not.toHaveBeenCalled();

            // The item should still be added to the buffer
            const buffer = Object.getOwnPropertyDescriptor(service, 'itemViewBuffer')?.value;
            expect(buffer.size).toBe(1);
            expect(buffer.get('1,1')).toBe(mockItem);
        }));

        it('should properly reset bufferFlushTimeout to null after flushing', fakeAsync(() => {
            // First verify the timeout is null initially
            expect(Object.getOwnPropertyDescriptor(service, 'bufferFlushTimeout')?.value).toBeNull();

            const mockItem = createMockItem(1, 1);
            (service as any).updateItemView(mockItem, mockItem.position);

            // Timeout should be set
            expect(Object.getOwnPropertyDescriptor(service, 'bufferFlushTimeout')?.value).not.toBeNull();

            // Complete the scheduled timeout
            tick(50);

            // Timeout should be reset to null
            expect(Object.getOwnPropertyDescriptor(service, 'bufferFlushTimeout')?.value).toBeNull();

            // If we add another item now, a new timeout should be scheduled
            const mockItem2 = createMockItem(2, 2);
            (service as any).updateItemView(mockItem2, mockItem2.position);

            // Verify a new timeout was created
            expect(Object.getOwnPropertyDescriptor(service, 'bufferFlushTimeout')?.value).not.toBeNull();
        }));

        it('should overwrite items with same position in buffer', fakeAsync(() => {
            const mockItem1 = createMockItem(1, 1, ItemType.Potion);
            const mockItem2 = createMockItem(1, 1, ItemType.Trap); // Same position, different type

            (service as any).updateItemView(mockItem1, mockItem1.position);
            (service as any).updateItemView(mockItem2, mockItem2.position);

            // Check that buffer has only one item
            const buffer = Object.getOwnPropertyDescriptor(service, 'itemViewBuffer')?.value;
            expect(buffer.size).toBe(1);

            // Check that the second item overwrote the first
            expect(buffer.get('1,1')).toBe(mockItem2);

            // Complete the scheduled timeout
            tick(50);
        }));

        it('should handle null items to indicate position clearing', fakeAsync(() => {
            const position = { row: 1, col: 1 };

            // First add an item
            const mockItem = createMockItem(1, 1, ItemType.Potion);
            (service as any).updateItemView(mockItem, position);

            // Then mark the position as empty by passing null
            (service as any).updateItemView(null, position);

            // Check that the buffer has the position with null
            const buffer = Object.getOwnPropertyDescriptor(service, 'itemViewBuffer')?.value;
            expect(buffer.size).toBe(1);
            expect(buffer.get('1,1')).toBeNull();

            // Complete the scheduled timeout
            tick(50);

            // Verify that clearCellAtPosition was called for this position
            expect(baseRendererMock.clearCellAtPosition).toHaveBeenCalledWith(position);
        }));
    });

    describe('flushItemViewBuffer', () => {
        it('should do nothing if buffer is empty', fakeAsync(() => {
            // Call flushItemViewBuffer directly
            (service as any).flushItemViewBuffer();

            // Verify that extractBufferData wasn't called since buffer is empty
            expect((service as any).extractBufferData).not.toHaveBeenCalled();
        }));

        it('should process buffered items and draw them', fakeAsync(() => {
            // Setup mock response for loadImage and getCachedImage
            const mockImage = createMockImage();
            baseRendererMock.loadImage.and.resolveTo(mockImage);
            baseRendererMock.getCachedImage.and.returnValue(mockImage);

            // Add an item to buffer
            const mockItem = createMockItem(1, 1);
            const position = mockItem.position;
            const buffer = Object.getOwnPropertyDescriptor(service, 'itemViewBuffer')?.value;
            buffer.set('1,1', mockItem);

            // Mock extractBufferData to return prepared buffer data
            const mockBufferData: BufferRenderResult = {
                renderableItems: [{ item: mockItem, imageUrl: ITEM_IMAGES_PATHS[mockItem.type] }],
                emptyPositions: [],
            };
            (service as any).extractBufferData.and.callFake(() => {
                // Manually clear the buffer as the real method would
                buffer.clear();
                return mockBufferData;
            });

            // Call flushItemViewBuffer directly
            (service as any).flushItemViewBuffer();

            // Resolve all promises
            tick();

            // Verify that helper methods were called
            expect((service as any).extractBufferData).toHaveBeenCalled();
            expect((service as any).preloadBufferedImages).toHaveBeenCalled();
            expect((service as any).renderBufferedItems).toHaveBeenCalled();

            // Verify that drawImageAtPosition was called with right parameters
            expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position, mockImage);

            // Check that buffer was cleared
            expect(buffer.size).toBe(0);
        }));

        it('should handle positions to clear and items to render separately', fakeAsync(() => {
            // Setup mock image
            const mockImage = createMockImage();
            baseRendererMock.loadImage.and.resolveTo(mockImage);
            baseRendererMock.getCachedImage.and.returnValue(mockImage);

            // Set up buffer with both an item and a position to clear
            const mockItem = createMockItem(1, 1);
            const buffer = Object.getOwnPropertyDescriptor(service, 'itemViewBuffer')?.value;
            buffer.set('1,1', mockItem);
            buffer.set('2,2', null); // Position to clear

            // Mock extractBufferData to return prepared buffer data
            const mockBufferData: BufferRenderResult = {
                renderableItems: [{ item: mockItem, imageUrl: ITEM_IMAGES_PATHS[mockItem.type] }],
                emptyPositions: [{ row: 2, col: 2 }],
            };
            (service as any).extractBufferData.and.callFake(() => {
                // Manually clear the buffer as the real method would
                buffer.clear();
                return mockBufferData;
            });

            // Call flushItemViewBuffer directly
            (service as any).flushItemViewBuffer();

            // Resolve all promises
            tick();

            // Verify that clearCellAtPosition was called for the empty position
            expect(baseRendererMock.clearCellAtPosition).toHaveBeenCalledWith({ row: 2, col: 2 });

            // Verify that drawImageAtPosition was called for the item
            expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(mockItem.position, mockImage);

            // Check that buffer was cleared
            expect(buffer.size).toBe(0);
        }));

        it('should handle errors silently during flush operation', fakeAsync(() => {
            // Setup a mock error to be thrown during image preloading
            const mockItem = createMockItem(1, 1);
            const buffer = Object.getOwnPropertyDescriptor(service, 'itemViewBuffer')?.value;
            buffer.set('1,1', mockItem);

            // Let extractBufferData work normally
            const mockBufferData: BufferRenderResult = {
                renderableItems: [{ item: mockItem, imageUrl: ITEM_IMAGES_PATHS[mockItem.type] }],
                emptyPositions: [],
            };
            (service as any).extractBufferData.and.callFake(() => {
                // Manually clear the buffer as the real method would
                buffer.clear();
                return mockBufferData;
            });

            // Make preloadBufferedImages throw an error
            (service as any).preloadBufferedImages.and.rejectWith(new Error('Simulated error'));

            // Call flushItemViewBuffer - this should not throw despite the error
            expect(() => {
                (service as any).flushItemViewBuffer();
                tick();
            }).not.toThrow();

            // Verify the method was called and error was handled silently
            expect((service as any).extractBufferData).toHaveBeenCalled();
            expect((service as any).preloadBufferedImages).toHaveBeenCalled();

            // The renderBufferedItems should not be called due to the error
            expect((service as any).renderBufferedItems).not.toHaveBeenCalled();

            // Buffer should still be cleared as part of error handling
            expect(buffer.size).toBe(0);
        }));
    });

    describe('extractBufferData', () => {
        it('should transform buffer content into RenderableItems and empty positions', () => {
            // Add items to buffer
            const mockItem1 = createMockItem(1, 1, ItemType.Potion);
            const mockItem2 = createMockItem(2, 2, ItemType.Trap);
            const buffer = Object.getOwnPropertyDescriptor(service, 'itemViewBuffer')?.value;
            buffer.set('1,1', mockItem1);
            buffer.set('2,2', mockItem2);
            buffer.set('3,3', null); // Position to clear

            // Call extractBufferData
            const result = (service as any).extractBufferData();

            // Verify the result
            expect(result.renderableItems.length).toBe(2);
            expect(result.emptyPositions.length).toBe(1);

            // Check renderableItems
            const foundItem1 = result.renderableItems.find((ri: RenderableItem) => ri.item.id === mockItem1.id);
            const foundItem2 = result.renderableItems.find((ri: RenderableItem) => ri.item.id === mockItem2.id);
            expect(foundItem1).toBeTruthy();
            expect(foundItem2).toBeTruthy();
            expect(foundItem1?.imageUrl).toBe(ITEM_IMAGES_PATHS[ItemType.Potion]);
            expect(foundItem2?.imageUrl).toBe(ITEM_IMAGES_PATHS[ItemType.Trap]);

            // Check emptyPositions
            expect(result.emptyPositions[0]).toEqual({ row: 3, col: 3 });

            // Buffer should be cleared
            expect(buffer.size).toBe(0);
        });

        it('should handle items with no associated image', () => {
            // Create a custom item type that doesn't have an image in ITEM_IMAGES_PATHS
            const invalidType = 'InvalidType' as unknown as ItemType;
            const mockItem = createMockItem(1, 1, invalidType);

            const buffer = Object.getOwnPropertyDescriptor(service, 'itemViewBuffer')?.value;
            buffer.set('1,1', mockItem);

            // Call extractBufferData
            const result = (service as any).extractBufferData();

            // Verify the result still includes the item but with empty imageUrl
            expect(result.renderableItems.length).toBe(1);
            expect(result.renderableItems[0].item).toBe(mockItem);
            expect(result.renderableItems[0].imageUrl).toBe('');
        });
    });

    describe('preloadBufferedImages', () => {
        it('should preload images and return an image map', async () => {
            // Setup mock image and response
            const mockImage = createMockImage();
            baseRendererMock.loadImage.and.resolveTo(mockImage);
            baseRendererMock.getCachedImage.and.returnValue(mockImage);
            baseRendererMock.isImageCached.and.returnValue(false);

            const renderableItems: RenderableItem[] = [
                {
                    item: createMockItem(1, 1, ItemType.Potion),
                    imageUrl: ITEM_IMAGES_PATHS[ItemType.Potion],
                },
                {
                    item: createMockItem(2, 2, ItemType.Trap),
                    imageUrl: ITEM_IMAGES_PATHS[ItemType.Trap],
                },
            ];

            const result = await (service as any).preloadBufferedImages(renderableItems);

            // Check that imageMap contains entries for both image URLs
            expect(result.size).toBe(2);
            expect(result.get(ITEM_IMAGES_PATHS[ItemType.Potion])).toBe(mockImage);
            expect(result.get(ITEM_IMAGES_PATHS[ItemType.Trap])).toBe(mockImage);

            // Verify that setCachedImage was called for both images
            expect(baseRendererMock.setCachedImage).toHaveBeenCalledTimes(2);
        });

        it('should use cached images when available', async () => {
            // Setup mock image and response
            const mockImage = createMockImage();
            baseRendererMock.getCachedImage.and.returnValue(mockImage);
            baseRendererMock.isImageCached.and.returnValue(true);

            const renderableItems: RenderableItem[] = [
                {
                    item: createMockItem(1, 1, ItemType.Potion),
                    imageUrl: ITEM_IMAGES_PATHS[ItemType.Potion],
                },
            ];

            const result = await (service as any).preloadBufferedImages(renderableItems);

            // Check that image was retrieved from cache
            expect(baseRendererMock.loadImage).not.toHaveBeenCalled();
            expect(result.get(ITEM_IMAGES_PATHS[ItemType.Potion])).toBe(mockImage);
        });

        it('should specifically handle the case where loadImage succeeds but getCachedImage fails', async () => {
            // Arrange
            const imageUrl = ITEM_IMAGES_PATHS[ItemType.Potion];
            const renderableItems: RenderableItem[] = [{ item: createMockItem(1, 1, ItemType.Potion), imageUrl }];
            const mockImage = createMockImage();

            // Set up a sequence of responses:
            // 1. isImageCached is false - needs to load
            baseRendererMock.isImageCached.and.returnValue(false);

            // 2. loadImage succeeds
            baseRendererMock.loadImage.and.resolveTo(mockImage);

            // 3. setCachedImage appears to succeed
            baseRendererMock.setCachedImage.and.stub();

            // 4. getCachedImage fails to retrieve the image - KEY SCENARIO FOR LINES 132-135
            // First time is inside the block, returns undefined
            let getCachedImageCallCount = 0;
            baseRendererMock.getCachedImage.and.callFake(() => {
                getCachedImageCallCount++;
                return undefined; // Always fail to get the image
            });

            // Act
            const result = await (service as any).preloadBufferedImages(renderableItems);

            // Assert
            expect(baseRendererMock.isImageCached).toHaveBeenCalledWith(imageUrl);
            expect(baseRendererMock.loadImage).toHaveBeenCalledWith(imageUrl);
            expect(baseRendererMock.setCachedImage).toHaveBeenCalledWith(imageUrl, mockImage);
            expect(baseRendererMock.getCachedImage).toHaveBeenCalledWith(imageUrl);
            expect(getCachedImageCallCount).toBeGreaterThan(0);
            expect(result.size).toBe(0); // No images were successfully loaded into the map
        });

        it('should handle mixed cache hits and misses for complete coverage', async () => {
            // Arrange
            const imageUrl1 = ITEM_IMAGES_PATHS[ItemType.Potion];
            const imageUrl2 = ITEM_IMAGES_PATHS[ItemType.Trap];
            const renderableItems: RenderableItem[] = [
                { item: createMockItem(1, 1, ItemType.Potion), imageUrl: imageUrl1 },
                { item: createMockItem(2, 2, ItemType.Trap), imageUrl: imageUrl2 },
            ];
            const mockImage = createMockImage();

            // First URL is cached, second isn't
            baseRendererMock.isImageCached.and.callFake((url) => url === imageUrl1);
            baseRendererMock.loadImage.and.resolveTo(mockImage);

            // Only the first URL returns an image from cache
            baseRendererMock.getCachedImage.and.callFake((url) => (url === imageUrl1 ? mockImage : undefined));

            // Act
            const result = await (service as any).preloadBufferedImages(renderableItems);

            // Assert
            expect(baseRendererMock.getCachedImage).toHaveBeenCalledTimes(2);
            expect(baseRendererMock.loadImage).toHaveBeenCalledWith(imageUrl2);
            expect(result.size).toBe(1);
            expect(result.has(imageUrl1)).toBeTrue();
            expect(result.has(imageUrl2)).toBeFalse();
        });
    });

    describe('renderBufferedItems', () => {
        it('should draw images for each item', () => {
            // Setup mock image
            const mockImage = createMockImage();
            const imageMap = new Map<string, HTMLImageElement>();

            const mockItem1 = createMockItem(1, 1, ItemType.Potion);
            const mockItem2 = createMockItem(2, 2, ItemType.Trap);

            const renderableItems: RenderableItem[] = [
                { item: mockItem1, imageUrl: ITEM_IMAGES_PATHS[ItemType.Potion] },
                { item: mockItem2, imageUrl: ITEM_IMAGES_PATHS[ItemType.Trap] },
            ];

            // Add images to map
            imageMap.set(ITEM_IMAGES_PATHS[ItemType.Potion], mockImage);
            imageMap.set(ITEM_IMAGES_PATHS[ItemType.Trap], mockImage);

            // Call renderBufferedItems
            (service as any).renderBufferedItems(renderableItems, imageMap);

            // Verify drawImageAtPosition was called for each item
            expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledTimes(2);
            expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(mockItem1.position, mockImage);
            expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(mockItem2.position, mockImage);
        });

        it('should skip rendering if image is not available', () => {
            // Create empty image map
            const imageMap = new Map<string, HTMLImageElement>();
            baseRendererMock.getCachedImage.and.returnValue(undefined);

            const mockItem = createMockItem(1, 1, ItemType.Potion);
            const renderableItems: RenderableItem[] = [{ item: mockItem, imageUrl: ITEM_IMAGES_PATHS[ItemType.Potion] }];

            // Call renderBufferedItems
            (service as any).renderBufferedItems(renderableItems, imageMap);

            // Verify drawImageAtPosition was not called
            expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
        });
    });

    describe('collectItemsToRender', () => {
        it('should separate items with images from empty positions', () => {
            const position1 = { row: 1, col: 1 };
            const position2 = { row: 2, col: 2 };
            const position3 = { row: 3, col: 3 };
            const mockItem = createMockItem(1, 1, ItemType.Potion);

            // Setup mock to return an item for position1 and null for position2 and position3
            boardServiceMock.findItemAtPosition.and.callFake((pos) => {
                if (pos.row === 1 && pos.col === 1) {
                    return mockItem;
                }
                return undefined;
            });

            const result = (service as any).collectItemsToRender([position1, position2, position3]);

            // Check that the result contains one image reference and two empty positions
            expect(result.imageReferences.length).toBe(1);
            expect(result.emptyPositions.length).toBe(2);

            // Check that the image reference contains the correct data
            const imageRef = result.imageReferences[0] as GridImageReference;
            expect(imageRef.position).toBe(position1);
            expect(imageRef.imageUrl).toBe(ITEM_IMAGES_PATHS[ItemType.Potion]);

            // Check that empty positions are correct
            expect(result.emptyPositions).toContain(position2);
            expect(result.emptyPositions).toContain(position3);
        });
    });

    describe('processItems', () => {
        it('should render items in batches when there are many positions', async () => {
            // Create a large set of positions
            const positions = Array.from({ length: 100 }, (_, i) => ({ row: Math.floor(i / 10), col: i % 10 }));
            const dirtySet = new Set(positions);

            // Spy on the batch rendering method
            const batchRenderSpy = spyOn<any>(service, 'batchRenderItems').and.resolveTo();

            // Execute the method
            await (service as any).processItems(dirtySet);

            // Verify batch rendering was used
            expect(batchRenderSpy).toHaveBeenCalledWith(jasmine.any(Array));
            expect(boardServiceMock.dirtyItems.set).toHaveBeenCalledWith(new Set());
        });

        it('should render items directly when there are few positions', async () => {
            // Create a small set of positions
            const positions = [
                { row: 1, col: 1 },
                { row: 2, col: 2 },
            ];
            const dirtySet = new Set(positions);

            // Spy on the direct rendering method
            const renderPositionsSpy = spyOn<any>(service, 'renderPositions').and.resolveTo();

            // Execute the method
            await (service as any).processItems(dirtySet);

            // Verify direct rendering was used
            expect(renderPositionsSpy).toHaveBeenCalledWith(jasmine.any(Array));
            expect(boardServiceMock.dirtyItems.set).toHaveBeenCalledWith(new Set());
        });
    });

    describe('renderPositions', () => {
        it('should update item view for positions with items and clear positions without items', async () => {
            const position1 = { row: 1, col: 1 };
            const position2 = { row: 2, col: 2 };
            const mockItem = createMockItem(1, 1, ItemType.Potion);

            // Mock findItemAtPosition to return an item for position1 and undefined for position2
            boardServiceMock.findItemAtPosition.and.callFake((pos) => {
                if (pos.row === 1 && pos.col === 1) {
                    return mockItem;
                }
                return undefined;
            });

            // Spy on updateItemView
            spyOn<any>(service, 'updateItemView').and.resolveTo();

            // Execute the method
            await (service as any).renderPositions([position1, position2]);

            // Verify updateItemView was called for position1 with an item and for position2 with null
            expect((service as any).updateItemView).toHaveBeenCalledWith(mockItem, position1);
            expect((service as any).updateItemView).toHaveBeenCalledWith(null, position2);
        });
    });

    describe('batchRenderItems', () => {
        it('should not render if context is not available', async () => {
            baseRendererMock.getContext.and.returnValue(null);

            const collectSpy = spyOn<any>(service, 'collectItemsToRender');

            await (service as any).batchRenderItems([{ row: 1, col: 1 }]);

            expect(collectSpy).not.toHaveBeenCalled();
        });

        it('should collect and render items when context is available', async () => {
            baseRendererMock.getContext.and.returnValue({} as CanvasRenderingContext2D);

            const positions = [{ row: 1, col: 1 }];
            const mockRenderResult = {
                imageReferences: [{ position: positions[0], imageUrl: 'test.png' }],
                emptyPositions: [],
            };

            spyOn<any>(service, 'collectItemsToRender').and.returnValue(mockRenderResult);
            spyOn<any>(service, 'preloadItemImages').and.resolveTo(new Map());
            const renderBatchSpy = spyOn<any>(service, 'renderItemBatch');

            await (service as any).batchRenderItems(positions);

            expect(renderBatchSpy).toHaveBeenCalled();
        });
    });

    describe('preloadItemImages', () => {
        it('should return empty map for empty references', async () => {
            const result = await (service as any).preloadItemImages([]);
            expect(result.size).toBe(0);
        });

        it('should preload and cache images', async () => {
            const mockImage = createMockImage();
            baseRendererMock.loadImage.and.resolveTo(mockImage);
            baseRendererMock.isImageCached.and.returnValue(false);
            baseRendererMock.getCachedImage.and.returnValue(mockImage);

            const references = [
                { position: { row: 1, col: 1 }, imageUrl: 'test1.png' },
                { position: { row: 2, col: 2 }, imageUrl: 'test2.png' },
            ];

            const result = await (service as any).preloadItemImages(references);

            expect(result.size).toBe(2);
            expect(baseRendererMock.loadImage).toHaveBeenCalledTimes(2);
            expect(baseRendererMock.setCachedImage).toHaveBeenCalledTimes(2);
        });
    });

    describe('renderItemBatch', () => {
        it('should not render if context is not available', () => {
            baseRendererMock.getContext.and.returnValue(null);

            (service as any).renderItemBatch([], [], new Map());

            expect(baseRendererMock.clearCellAtPosition).not.toHaveBeenCalled();
            expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
        });

        it('should clear empty positions and draw images', () => {
            baseRendererMock.getContext.and.returnValue({} as CanvasRenderingContext2D);

            const mockImage = createMockImage();
            const imageMap = new Map<string, HTMLImageElement>();
            imageMap.set('test.png', mockImage);

            const emptyPositions = [{ row: 1, col: 1 }];
            const imageReferences = [{ position: { row: 2, col: 2 }, imageUrl: 'test.png' }];

            (service as any).renderItemBatch(imageReferences, emptyPositions, imageMap);

            expect(baseRendererMock.clearCellAtPosition).toHaveBeenCalledWith(emptyPositions[0]);
            expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(imageReferences[0].position, mockImage);
        });

        it('should not draw if image is not found', () => {
            baseRendererMock.getContext.and.returnValue({} as CanvasRenderingContext2D);
            baseRendererMock.getCachedImage.and.returnValue(undefined);

            const imageReferences = [{ position: { row: 2, col: 2 }, imageUrl: 'test.png' }];

            (service as any).renderItemBatch(imageReferences, [], new Map());

            expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
        });
    });

    describe('clearing items', () => {
        it('should properly clear positions when items are removed', fakeAsync(() => {
            // Arrange
            const position1 = { row: 1, col: 1 };
            const position2 = { row: 2, col: 2 };
            const mockItem1 = createMockItem(1, 1);
            const mockItem2 = createMockItem(2, 2);

            // Act - Add items first
            (service as any).updateItemView(mockItem1, position1);
            (service as any).updateItemView(mockItem2, position2);

            // Force the flush
            tick(50);

            // Reset the spy counts
            baseRendererMock.clearCellAtPosition.calls.reset();
            flushItemViewBufferSpy.calls.reset();

            // Now remove the items by setting them to null
            (service as any).updateItemView(null, position1);
            (service as any).updateItemView(null, position2);

            // Wait for the flush timeout to complete
            tick(50);

            // Assert
            // Verify flushItemViewBuffer was called
            expect(flushItemViewBufferSpy).toHaveBeenCalledTimes(1);

            // Verify clearCellAtPosition was called for both positions
            expect(baseRendererMock.clearCellAtPosition).toHaveBeenCalledTimes(2);
            expect(baseRendererMock.clearCellAtPosition).toHaveBeenCalledWith(position1);
            expect(baseRendererMock.clearCellAtPosition).toHaveBeenCalledWith(position2);
        }));

        it('should handle removing an item that was just added', fakeAsync(() => {
            // Arrange
            const position = { row: 1, col: 1 };
            const mockItem = createMockItem(1, 1);

            // Add an item
            (service as any).updateItemView(mockItem, position);

            // Immediately remove it before the flush happens
            (service as any).updateItemView(null, position);

            // Wait for the flush to happen
            tick(50);

            // Assert
            // Only one flush should occur
            expect(flushItemViewBufferSpy).toHaveBeenCalledTimes(1);

            // The position should be cleared
            expect(baseRendererMock.clearCellAtPosition).toHaveBeenCalledWith(position);

            // No drawing should occur since the item was removed before rendering
            expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
        }));
    });
});
