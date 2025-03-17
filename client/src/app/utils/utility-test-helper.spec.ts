import { TestBed } from '@angular/core/testing';
import { GameSize } from '@common/enums/game-size.enum';
import { utilityTestHelper } from './utility-test-helper';

describe('utilityTestHelper', () => {
    let mockCanvas: HTMLCanvasElement;

    beforeEach(() => {
        TestBed.configureTestingModule({});

        mockCanvas = document.createElement('canvas');
        Object.defineProperty(mockCanvas, 'width', { configurable: true, value: 600 });
        Object.defineProperty(mockCanvas, 'height', { configurable: true, value: 600 });

        const mockRect = {
            left: 50,
            top: 50,
            right: 650,
            bottom: 650,
            width: 600,
            height: 600,
            x: 50,
            y: 50,
            toJSON: () => ({}),
        };

        spyOn(mockCanvas, 'getBoundingClientRect').and.returnValue(mockRect);
    });

    it('should provide access to GameSizeConverter', () => {
        expect(utilityTestHelper.gameSizeConverter).toBeDefined();

        const smallGridSize = 10;
        const result = utilityTestHelper.gameSizeConverter.toNumber(GameSize.Small);
        expect(result).toBe(smallGridSize);
    });

    it('should provide access to grid utilities', () => {
        expect(utilityTestHelper.gridUtils).toBeDefined();
        expect(utilityTestHelper.gridUtils.calculateGridIndex).toBeDefined();

        const halfwayX = 350;
        const halfwayY = 350;
        const expectedCol = 5;
        const expectedRow = 5;

        const result = utilityTestHelper.gridUtils.calculateGridIndex(halfwayX, halfwayY, mockCanvas, GameSize.Small);

        expect(result).toEqual({ col: expectedCol, row: expectedRow });
    });
});
