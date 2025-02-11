import { convertGameSizeToNumber } from './game-size.util';
import { GameSize } from '@common/enums/game/game-size.enum';

const SMALL_GAME_SIZE = 10;
const MEDIUM_GAME_SIZE = 15;
const LARGE_GAME_SIZE = 20;

describe('convertGameSizeToNumber', () => {
    it('should return 10 when given GameSize["10x10"]', () => {
        const result = convertGameSizeToNumber(GameSize['10x10']);
        expect(result).toBe(SMALL_GAME_SIZE);
    });

    it('should return 15 when given GameSize["15x15"]', () => {
        const result = convertGameSizeToNumber(GameSize['15x15']);
        expect(result).toBe(MEDIUM_GAME_SIZE);
    });

    it('should return 20 when given GameSize["20x20"]', () => {
        const result = convertGameSizeToNumber(GameSize['20x20']);
        expect(result).toBe(LARGE_GAME_SIZE);
    });

    it('should return 10 when given an unknown game size', () => {
        // Since GameSize only accepts defined values, we cast an unknown string as GameSize.
        const unknownSize = 'unknown' as GameSize;
        const result = convertGameSizeToNumber(unknownSize);
        expect(result).toBe(SMALL_GAME_SIZE);
    });
});
