import { convertGameSizeToNumber } from './game-size.util';
import { GameSize } from '@common/enums/game/game-size.enum';

describe('convertGameSizeToNumber', () => {
  it('should return 10 when given GameSize["10x10"]', () => {
    const result = convertGameSizeToNumber(GameSize['10x10']);
    expect(result).toBe(10);
  });

  it('should return 15 when given GameSize["15x15"]', () => {
    const result = convertGameSizeToNumber(GameSize['15x15']);
    expect(result).toBe(15);
  });

  it('should return 20 when given GameSize["20x20"]', () => {
    const result = convertGameSizeToNumber(GameSize['20x20']);
    expect(result).toBe(20);
  });

  it('should return 10 when given an unknown game size', () => {
    // Since GameSize only accepts defined values, we cast an unknown string as GameSize.
    const unknownSize = 'unknown' as GameSize;
    const result = convertGameSizeToNumber(unknownSize);
    expect(result).toBe(10);
  });
});
