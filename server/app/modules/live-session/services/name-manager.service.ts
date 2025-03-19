import { MAX_NAME_SUGGESTION_ATTEMPTS } from '@app/modules/live-session/constants/name-manager.constants';
import { Injectable, Logger } from '@nestjs/common';
import { SessionRegistryService } from './session-registry.service';

/**
 * Service responsible for managing player name uniqueness within sessions
 */
@Injectable()
export class NameManagerService {
    private readonly logger = new Logger(NameManagerService.name);
    private readonly sessionPlayerNames = new Map<string, Set<string>>();

    constructor(private readonly sessionRegistry: SessionRegistryService) {}

    isNameAvailable(sessionId: string, name: string): boolean {
        const normalizedName = name.toLowerCase();

        const sessionNames = this.sessionPlayerNames.get(sessionId);

        if (!sessionNames) {
            return true;
        }

        return !sessionNames.has(normalizedName);
    }

    reserveName(sessionId: string, name: string): boolean {
        const normalizedName = name.toLowerCase();

        if (!this.sessionRegistry.sessionExists(sessionId)) {
            this.logger.warn(`Cannot reserve name: session ${sessionId} not found`);
            return false;
        }

        let sessionNames = this.sessionPlayerNames.get(sessionId);
        if (!sessionNames) {
            sessionNames = new Set<string>();
            this.sessionPlayerNames.set(sessionId, sessionNames);
        }

        if (sessionNames.has(normalizedName)) {
            this.logger.warn(`Name '${name}' is already in use in session ${sessionId}`);
            return false;
        }

        sessionNames.add(normalizedName);
        this.logger.log(`Reserved name '${name}' in session ${sessionId}`);
        return true;
    }

    releaseName(sessionId: string, name: string): boolean {
        const normalizedName = name.toLowerCase();

        const sessionNames = this.sessionPlayerNames.get(sessionId);

        if (!sessionNames) {
            return false;
        }

        const released = sessionNames.delete(normalizedName);

        if (sessionNames.size === 0) {
            this.sessionPlayerNames.delete(sessionId);
        }

        if (released) {
            this.logger.log(`Released name '${name}' in session ${sessionId}`);
        }

        return released;
    }

    suggestUniqueName(sessionId: string, originalName: string): string {
        if (this.isNameAvailable(sessionId, originalName)) {
            return originalName;
        }

        let counter = 2;
        let suggestedName = `${originalName}-${counter}`;

        while (!this.isNameAvailable(sessionId, suggestedName) && counter < MAX_NAME_SUGGESTION_ATTEMPTS) {
            counter++;
            suggestedName = `${originalName}-${counter}`;
        }

        this.logger.log(`Suggested unique name '${suggestedName}' for original name '${originalName}'`);
        return suggestedName;
    }

    clearSessionNames(sessionId: string): void {
        if (this.sessionPlayerNames.has(sessionId)) {
            this.sessionPlayerNames.delete(sessionId);
            this.logger.log(`Cleared all names for session ${sessionId}`);
        }
    }
}
