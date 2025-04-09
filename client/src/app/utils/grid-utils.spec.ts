// import { TestBed } from '@angular/core/testing';
// import { GameSizeConverter } from '@app/constants/game-size.constants';
// import { Position } from '@app/interfaces/core/coordinate.interface';
// import { calculateGridIndex } from '@app/utils/grid-utils';
// import { GameSize } from '@common/enums/game-size.enum';

// describe('GridUtils', () => {
//     let mockCanvas: HTMLCanvasElement;
//     let mockCanvasBoundingRect: DOMRect;

//     const CANVAS_SIZE = 600;
//     const CANVAS_OFFSET = 50;
//     const POSITION_30PX = 30;
//     const POSITION_60PX = 60;
//     const POSITION_100PX = 100;
//     const POSITION_120PX = 120;
//     const POSITION_150PX = 150;
//     const POSITION_180PX = 180;
//     const POSITION_200PX = 200;
//     const POSITION_300PX = 300;
//     const CANVAS_WIDTH_400 = 400;
//     const CANVAS_HEIGHT_800 = 800;

//     beforeEach(() => {
//         TestBed.configureTestingModule({});

//         mockCanvas = document.createElement('canvas');
//         Object.defineProperty(mockCanvas, 'width', { configurable: true, value: CANVAS_SIZE });
//         Object.defineProperty(mockCanvas, 'height', { configurable: true, value: CANVAS_SIZE });

//         mockCanvasBoundingRect = {
//             left: CANVAS_OFFSET,
//             top: CANVAS_OFFSET,
//             right: CANVAS_OFFSET + CANVAS_SIZE,
//             bottom: CANVAS_OFFSET + CANVAS_SIZE,
//             width: CANVAS_SIZE,
//             height: CANVAS_SIZE,
//             x: CANVAS_OFFSET,
//             y: CANVAS_OFFSET,
//             toJSON: () => ({}),
//         };

//         spyOn(mockCanvas, 'getBoundingClientRect').and.returnValue(mockCanvasBoundingRect);
//     });

//     describe('calculateGridIndex', () => {
//         it('should convert client coordinates to correct grid position for small grid', () => {
//             const inputClientX = CANVAS_OFFSET + POSITION_30PX;
//             const inputClientY = CANVAS_OFFSET + POSITION_60PX;
//             const inputGameSize = GameSize.Small;
//             const expectedPosition: Position = { col: 0, row: 1 };

//             const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

//             expect(actualPosition).toEqual(expectedPosition);
//         });

//         it('should convert client coordinates to correct grid position for medium grid', () => {
//             const inputClientX = CANVAS_OFFSET + POSITION_300PX;
//             const inputClientY = CANVAS_OFFSET + POSITION_150PX;
//             const inputGameSize = GameSize.Medium;
//             const expectedPosition: Position = { col: 7, row: 3 };

//             const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

//             expect(actualPosition).toEqual(expectedPosition);
//         });

//         it('should convert client coordinates to correct grid position for large grid', () => {
//             const inputClientX = CANVAS_OFFSET + POSITION_300PX;
//             const inputClientY = CANVAS_OFFSET + POSITION_300PX;
//             const inputGameSize = GameSize.Large;
//             const expectedPosition: Position = { col: 10, row: 10 };

//             const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

//             expect(actualPosition).toEqual(expectedPosition);
//         });

//         it('should handle coordinates outside canvas by clamping to grid boundaries', () => {
//             const inputClientX = -CANVAS_OFFSET;
//             const inputClientY = 1000;
//             const inputGameSize = GameSize.Medium;
//             const gridSize = GameSizeConverter.toNumber(inputGameSize);
//             const expectedPosition: Position = { col: 0, row: gridSize - 1 };

//             const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

//             expect(actualPosition).toEqual(expectedPosition);
//         });

//         it('should calculate position at exact grid cell boundary', () => {
//             const inputClientX = CANVAS_OFFSET + POSITION_180PX;
//             const inputClientY = CANVAS_OFFSET + POSITION_120PX;
//             const inputGameSize = GameSize.Small;
//             const expectedPosition: Position = { col: 3, row: 2 };

//             const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

//             expect(actualPosition).toEqual(expectedPosition);
//         });

//         it('should handle a canvas with different width and height', () => {
//             Object.defineProperty(mockCanvas, 'width', { configurable: true, value: CANVAS_WIDTH_400 });
//             Object.defineProperty(mockCanvas, 'height', { configurable: true, value: CANVAS_HEIGHT_800 });

//             mockCanvasBoundingRect = {
//                 ...mockCanvasBoundingRect,
//                 width: CANVAS_WIDTH_400,
//                 height: CANVAS_HEIGHT_800,
//                 right: CANVAS_OFFSET + CANVAS_WIDTH_400,
//                 bottom: CANVAS_OFFSET + CANVAS_HEIGHT_800,
//             };

//             const inputClientX = CANVAS_OFFSET + POSITION_100PX;
//             const inputClientY = CANVAS_OFFSET + POSITION_200PX;
//             const inputGameSize = GameSize.Small;
//             const expectedPosition: Position = { col: 2, row: 2 };

//             const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

//             expect(actualPosition).toEqual(expectedPosition);
//         });

//         it('should handle coordinates at the exact edge of the canvas', () => {
//             const inputClientX = CANVAS_OFFSET + CANVAS_SIZE;
//             const inputClientY = CANVAS_OFFSET + CANVAS_SIZE;
//             const inputGameSize = GameSize.Small;
//             const gridSize = GameSizeConverter.toNumber(inputGameSize);
//             const expectedPosition: Position = { col: gridSize - 1, row: gridSize - 1 };

//             const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

//             expect(actualPosition).toEqual(expectedPosition);
//         });
//     });

//     describe('Internal functionality through edge cases', () => {
//         it('should correctly handle canvas coordinates calculation', () => {
//             const inputClientX = CANVAS_OFFSET;
//             const inputClientY = CANVAS_OFFSET;
//             const inputGameSize = GameSize.Medium;
//             const expectedPosition: Position = { col: 0, row: 0 };

//             const actualPosition = calculateGridIndex(inputClientX, inputClientY, mockCanvas, inputGameSize);

//             expect(actualPosition).toEqual(expectedPosition);
//         });

//         it('should correctly normalize coordinates', () => {
//             const halfwayPoint = CANVAS_OFFSET + CANVAS_SIZE / 2;
//             const inputGameSize = GameSize.Small;
//             const gridSize = GameSizeConverter.toNumber(inputGameSize);
//             const expectedPosition: Position = { col: gridSize / 2, row: gridSize / 2 };

//             const actualPosition = calculateGridIndex(halfwayPoint, halfwayPoint, mockCanvas, inputGameSize);

//             expect(actualPosition).toEqual(expectedPosition);
//         });

//         it('should correctly calculate grid position from normalized coordinates', () => {
//             const tenPercent = 0.1;
//             const twentyPercent = 0.2;
//             const tenPercentPoint = CANVAS_OFFSET + CANVAS_SIZE * tenPercent;
//             const twentyPercentPoint = CANVAS_OFFSET + CANVAS_SIZE * twentyPercent;
//             const inputGameSize = GameSize.Small;
//             const expectedPosition: Position = { col: 1, row: 2 };

//             const actualPosition = calculateGridIndex(tenPercentPoint, twentyPercentPoint, mockCanvas, inputGameSize);

//             expect(actualPosition).toEqual(expectedPosition);
//         });
//     });
// });
