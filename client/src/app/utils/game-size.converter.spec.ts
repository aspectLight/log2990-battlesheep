import { TestBed } from '@angular/core/testing';
import { GAME_SIZE_MAP } from '@app/constants/game-size.constants';
import { GameSize } from '@common/enums/game-size.enum';

const SMALL_GRID_SIZE = 10;
const MEDIUM_GRID_SIZE = 15;
const LARGE_GRID_SIZE = 20;

describe('GAME_SIZE_MAP', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({});
    });

    it('should map Small game size to 10', () => {
        expect(GAME_SIZE_MAP[GameSize.Small]).toBe(SMALL_GRID_SIZE);
    });

    it('should map Medium game size to 15', () => {
        expect(GAME_SIZE_MAP[GameSize.Medium]).toBe(MEDIUM_GRID_SIZE);
    });

    it('should map Large game size to 20', () => {
        expect(GAME_SIZE_MAP[GameSize.Large]).toBe(LARGE_GRID_SIZE);
    });
});
