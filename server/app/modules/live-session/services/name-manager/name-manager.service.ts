import { MAX_NAME_SUGGESTION_ATTEMPTS } from '@app/modules/live-session/constants/name-manager.constants';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class NameManagerService {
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
            return false;
        }

        let sessionNames = this.sessionPlayerNames.get(sessionId);
        if (!sessionNames) {
            sessionNames = new Set<string>();
            this.sessionPlayerNames.set(sessionId, sessionNames);
        }

        if (sessionNames.has(normalizedName)) {
            return false;
        }

        sessionNames.add(normalizedName);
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

        return released;
    }

    suggestUniqueName(sessionId: string, originalName: string): string {
        if (this.isNameAvailable(sessionId, originalName)) {
            return originalName;
        }

        let counter = 1;
        let suggestedName = `${originalName}-${counter}`;

        while (!this.isNameAvailable(sessionId, suggestedName) && counter < MAX_NAME_SUGGESTION_ATTEMPTS) {
            counter++;
            suggestedName = `${originalName}-${counter}`;
        }

        return suggestedName;
    }

    clearSessionNames(sessionId: string): void {
        if (this.sessionPlayerNames.has(sessionId)) {
            this.sessionPlayerNames.delete(sessionId);
        }
    }
}
