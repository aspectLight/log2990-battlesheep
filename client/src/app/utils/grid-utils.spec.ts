import { TestBed } from '@angular/core/testing';
import { GAME_SIZE_MAP } from '@app/constants/game-size.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { calculateGridIndex } from '@app/utils/grid-utils';
import { GameSize } from '@common/enums/game-size.enum';

fdescribe('GridUtils', () => {
    let mockCanvas: HTMLCanvasElement;
    let mockCanvasBoundingRect: DOMRect;

    const CANVAS_SIZE = 600;
    const CANVAS_OFFSET = 50;
    const POSITION_30PX = 30;
    const POSITION_60PX = 60;
    const POSITION_100PX = 100;
    const POSITION_200PX = 200;
    const POSITION_300PX = 300;
    const CANVAS_WIDTH_400 = 400;
    const CANVAS_HEIGHT_800 = 800;

    beforeEach(() => {
        TestBed.configureTestingModule({});

        mockCanvas = document.createElement('canvas');
        Object.defineProperty(mockCanvas, 'width', { configurable: true, value: CANVAS_SIZE });
        Object.defineProperty(mockCanvas, 'height', { configurable: true, value: CANVAS_SIZE });

        mockCanvasBoundingRect = {
            left: CANVAS_OFFSET,
            top: CANVAS_OFFSET,
            right: CANVAS_OFFSET + CANVAS_SIZE,
            bottom: CANVAS_OFFSET + CANVAS_SIZE,
            width: CANVAS_SIZE,
            height: CANVAS_SIZE,
            x: CANVAS_OFFSET,
            y: CANVAS_OFFSET,
            toJSON: () => ({}),
        };

        spyOn(mockCanvas, 'getBoundingClientRect').and.returnValue(mockCanvasBoundingRect);
    });

    describe('calculateGridIndex', () => {
        it('should convert client coordinates to correct grid position for small grid', () => {
            // Arrange
            const inputClientX = CANVAS_OFFSET + POSITION_60PX;
            const inputClientY = CANVAS_OFFSET + POSITION_60PX;
            const inputGameSize = GameSize.Small;
            const expectedPosition: Position = { col: 1, row: 1 };

            // Act
            const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

            // Assert
            expect(actualPosition).toEqual(expectedPosition);
        });

        it('should convert client coordinates to correct grid position for medium grid', () => {
            // Arrange
            const inputClientX = CANVAS_OFFSET + POSITION_100PX;
            const inputClientY = CANVAS_OFFSET + POSITION_200PX;
            const inputGameSize = GameSize.Medium;
            const expectedPosition: Position = { col: 2, row: 5 };

            // Act
            const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

            // Assert
            expect(actualPosition).toEqual(expectedPosition);
        });

        it('should convert client coordinates to correct grid position for large grid', () => {
            // Arrange
            const inputClientX = CANVAS_OFFSET + POSITION_300PX;
            const inputClientY = CANVAS_OFFSET + POSITION_100PX;
            const inputGameSize = GameSize.Large;
            const expectedPosition: Position = { col: 10, row: 3 };

            // Act
            const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

            // Assert
            expect(actualPosition).toEqual(expectedPosition);
        });

        it('should handle coordinates outside canvas by clamping to grid boundaries', () => {
            // Arrange
            const inputClientX = CANVAS_OFFSET - POSITION_30PX; // Before canvas
            const inputClientY = CANVAS_OFFSET + CANVAS_SIZE + POSITION_30PX; // Beyond canvas
            const inputGameSize = GameSize.Small;
            const expectedPosition: Position = { col: 0, row: 9 }; // Small grid is 10x10

            // Act
            const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

            // Assert
            expect(actualPosition).toEqual(expectedPosition);
        });

        it('should handle a canvas with different width and height', () => {
            // Arrange
            Object.defineProperty(mockCanvas, 'width', { configurable: true, value: CANVAS_WIDTH_400 });
            Object.defineProperty(mockCanvas, 'height', { configurable: true, value: CANVAS_HEIGHT_800 });

            mockCanvasBoundingRect = {
                ...mockCanvasBoundingRect,
                width: CANVAS_WIDTH_400,
                height: CANVAS_HEIGHT_800,
                right: CANVAS_OFFSET + CANVAS_WIDTH_400,
                bottom: CANVAS_OFFSET + CANVAS_HEIGHT_800,
            };

            // Update the existing spy instead of creating a new one
            (mockCanvas.getBoundingClientRect as jasmine.Spy).and.returnValue(mockCanvasBoundingRect);

            const inputClientX = CANVAS_OFFSET + POSITION_100PX;
            const inputClientY = CANVAS_OFFSET + POSITION_200PX;
            const inputGameSize = GameSize.Small;
            const expectedPosition: Position = { col: 2, row: 2 };

            // Act
            const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

            // Assert
            expect(actualPosition).toEqual(expectedPosition);
        });

        it('should handle client vs display dimensions properly', () => {
            // Arrange
            // Mock clientWidth/clientHeight different from width/height
            Object.defineProperty(mockCanvas, 'clientWidth', { value: CANVAS_WIDTH_400 });
            Object.defineProperty(mockCanvas, 'clientHeight', { value: CANVAS_HEIGHT_800 });

            const inputClientX = CANVAS_OFFSET + POSITION_100PX;
            const inputClientY = CANVAS_OFFSET + POSITION_200PX;
            const inputGameSize = GameSize.Small;
            const expectedPosition: Position = { col: 2, row: 2 };

            // Act
            const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

            // Assert
            expect(actualPosition).toEqual(expectedPosition);
        });
    });

    describe('Internal functionality through edge cases', () => {
        it('should correctly handle canvas coordinates calculation', () => {
            const inputClientX = CANVAS_OFFSET;
            const inputClientY = CANVAS_OFFSET;
            const inputGameSize = GameSize.Medium;
            const expectedPosition: Position = { col: 0, row: 0 };

            const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

            expect(actualPosition).toEqual(expectedPosition);
        });

        it('should correctly normalize coordinates', () => {
            const halfwayPoint = CANVAS_OFFSET + CANVAS_SIZE / 2;
            const inputGameSize = GameSize.Small;
            const gridSize = GAME_SIZE_MAP[inputGameSize];
            const expectedPosition: Position = { col: gridSize / 2, row: gridSize / 2 };

            const actualPosition = calculateGridIndex(halfwayPoint, halfwayPoint, mockCanvas, inputGameSize);

            expect(actualPosition).toEqual(expectedPosition);
        });

        it('should correctly calculate grid position from normalized coordinates', () => {
            const tenPercent = 0.1;
            const twentyPercent = 0.2;
            const tenPercentPoint = CANVAS_OFFSET + CANVAS_SIZE * tenPercent;
            const twentyPercentPoint = CANVAS_OFFSET + CANVAS_SIZE * twentyPercent;
            const inputGameSize = GameSize.Small;
            const expectedPosition: Position = { col: 1, row: 2 };

            const actualPosition = calculateGridIndex(tenPercentPoint, twentyPercentPoint, mockCanvas, inputGameSize);

            expect(actualPosition).toEqual(expectedPosition);
        });
    });
});
