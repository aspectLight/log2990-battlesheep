import { Observable } from 'rxjs';

/**
 * Type for validation results
 */
export type ValidationResult<T> = [T, Observable<never>] | [T, null];
