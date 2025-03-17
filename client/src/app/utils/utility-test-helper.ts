import { GameSizeConverter } from './game-size.converter';
import * as gridUtils from './grid-utils';

/**
 * This is a helper file that explicitly imports all utility files
 * to ensure they're recognized by the test coverage tools.
 *
 * It exports them in a way that makes them easily accessible for tests.
 */
export const utilityTestHelper = {
    gameSizeConverter: GameSizeConverter,
    gridUtils,
};

export default utilityTestHelper;
