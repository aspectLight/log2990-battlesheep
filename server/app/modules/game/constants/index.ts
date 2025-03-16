import { getOperationsDoc } from './get-operations';
import { modifyOperationsDoc } from './modify-operations';

/**
 * Combined swagger documentation for all game operations
 */
export const gameDocumentation = {
    ...getOperationsDoc,
    ...modifyOperationsDoc,
} as const;
