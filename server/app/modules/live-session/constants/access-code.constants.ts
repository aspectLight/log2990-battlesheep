/**
 * Constants related to session access codes
 */

/**
 * Range for the random number to generate an access code
 * Determines the maximum possible value for a generated access code
 */
export const ACCESS_CODE_RANGE = 10000; // 4 digits (0-9999)

/**
 * Length of the access code
 * All access codes will be padded to this length
 */
export const ACCESS_CODE_LENGTH = 4;

/**
 * Character used for padding the access code to the required length
 */
export const ACCESS_CODE_PADDING = '0';
