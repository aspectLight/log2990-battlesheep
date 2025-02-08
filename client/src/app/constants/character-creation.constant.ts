import { Validators } from '@angular/forms';

const CHARACTER_NAME_MIN_LENGTH = 4;
const CHARACTER_NAME_MAX_LENGTH = 10;

export const CHARACTER_NAME_VALIDATORS = [
    Validators.required,
    Validators.minLength(CHARACTER_NAME_MIN_LENGTH),
    Validators.maxLength(CHARACTER_NAME_MAX_LENGTH),
    Validators.pattern(new RegExp(`^[a-zA-Z0-9-]{${CHARACTER_NAME_MIN_LENGTH},${CHARACTER_NAME_MAX_LENGTH}}$`)),
];
