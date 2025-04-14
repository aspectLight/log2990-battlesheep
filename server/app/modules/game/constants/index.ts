import { getOperationsDoc } from './get-operations';
import { modifyOperationsDoc } from './modify-operations';

export const gameDocumentation = {
    ...getOperationsDoc,
    ...modifyOperationsDoc,
} as const;
