import {
    DESCRIPTION_MAX_LENGTH,
    DESCRIPTION_MAX_LENGTH_ERROR,
    DESCRIPTION_MIN_LENGTH,
    DESCRIPTION_MIN_LENGTH_ERROR,
    DESCRIPTION_WHITESPACE_ERROR,
} from '@app/shared/constants/validation/description.constants';
import {
    NAME_INVALID_CHARS_ERROR,
    NAME_MAX_LENGTH,
    NAME_MAX_LENGTH_ERROR,
    NAME_MIN_LENGTH,
    NAME_MIN_LENGTH_ERROR,
    NAME_WHITESPACE_ERROR,
} from '@app/shared/constants/validation/name.constants';

export const NAME_PATTERN = /^[a-zA-Z0-9\s-]+$/;

export const GAME_METADATA = {
    name: {
        maxLength: NAME_MAX_LENGTH,
        minLength: NAME_MIN_LENGTH,
        validation: {
            minLengthError: NAME_MIN_LENGTH_ERROR,
            maxLengthError: NAME_MAX_LENGTH_ERROR,
            invalidCharsError: NAME_INVALID_CHARS_ERROR,
            whitespaceError: NAME_WHITESPACE_ERROR,
        },
        pattern: NAME_PATTERN,
    },
    description: {
        maxLength: DESCRIPTION_MAX_LENGTH,
        minLength: DESCRIPTION_MIN_LENGTH,
        validation: {
            minLengthError: DESCRIPTION_MIN_LENGTH_ERROR,
            maxLengthError: DESCRIPTION_MAX_LENGTH_ERROR,
            whitespaceError: DESCRIPTION_WHITESPACE_ERROR,
        },
    },
} as const;
