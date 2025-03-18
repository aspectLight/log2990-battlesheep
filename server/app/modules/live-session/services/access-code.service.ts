import { ACCESS_CODE_LENGTH, ACCESS_CODE_PADDING, ACCESS_CODE_RANGE } from '@app/modules/live-session/constants/access-code.constants';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Service responsible for generating and validating session access codes
 */
@Injectable()
export class AccessCodeService {
    private readonly logger = new Logger(AccessCodeService.name);
    private readonly usedCodes = new Set<string>();

    constructor(private readonly logger: Logger) {}

    /**
     * Generate a unique access code
     */
    generateUniqueCode(): string {
        let accessCode: string;
        let attempts = 0;
        const maxAttempts = 10;

        do {
            const randomNum = Math.floor(Math.random() * ACCESS_CODE_RANGE);
            accessCode = randomNum.toString().padStart(ACCESS_CODE_LENGTH, ACCESS_CODE_PADDING);
            attempts++;

            if (attempts >= maxAttempts) {
                this.logger.warn(`Failed to generate a unique code after ${maxAttempts} attempts`);

                const timestamp = Date.now().toString().slice(-ACCESS_CODE_LENGTH);
                accessCode = timestamp.padStart(ACCESS_CODE_LENGTH, ACCESS_CODE_PADDING);
                break;
            }
        } while (this.isCodeInUse(accessCode));

        this.usedCodes.add(accessCode);
        this.logger.log(`Generated access code: ${accessCode}`);
        return accessCode;
    }

    /**
     * Reserve an access code
     */
    reserveCode(code: string): boolean {
        if (this.isCodeInUse(code)) {
            return false;
        }
        this.usedCodes.add(code);
        return true;
    }

    /**
     * Release an access code
     */
    releaseCode(code: string): boolean {
        return this.usedCodes.delete(code);
    }

    /**
     * Check if an access code is already in use
     */
    isCodeInUse(code: string): boolean {
        return this.usedCodes.has(code);
    }

    /**
     * Validate an access code format
     */
    isValidFormat(code: string): boolean {
        return /^\d+$/.test(code) && code.length === ACCESS_CODE_LENGTH;
    }

    /**
     * Validate an access code
     */
    isValidCode(code: string): boolean {
        return this.isValidFormat(code) && this.isCodeInUse(code);
    }
}
