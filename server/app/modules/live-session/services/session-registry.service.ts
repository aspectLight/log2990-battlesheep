import { GameLobby } from '@app/modules/live-session/models/lobby';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Service for registering and tracking game lobbies across the system
 */
@Injectable()
export class SessionRegistryService {
    private readonly logger = new Logger(SessionRegistryService.name);
    private readonly lobbies = new Map<string, GameLobby>();

    /**
     * Register a new lobby
     * @param channelId The unique identifier for the lobby
     * @param lobby The lobby to register
     */
    registerSession(channelId: string, lobby: GameLobby): void {
        this.logger.log(`Registering lobby ${channelId}`);
        this.lobbies.set(channelId, lobby);
    }

    /**
     * Get a lobby by ID
     * @param channelId The unique identifier for the lobby
     * @returns The lobby if found, undefined otherwise
     */
    getSession(channelId: string): GameLobby | undefined {
        return this.lobbies.get(channelId);
    }

    /**
     * Delete a lobby
     * @param channelId The unique identifier for the lobby to delete
     * @returns True if the lobby was deleted, false otherwise
     */
    deleteSession(channelId: string): boolean {
        this.logger.log(`Deleting lobby ${channelId}`);
        return this.lobbies.delete(channelId);
    }

    /**
     * Check if a lobby exists
     * @param channelId The unique identifier for the lobby
     * @returns True if the lobby exists, false otherwise
     */
    sessionExists(channelId: string): boolean {
        return this.lobbies.has(channelId);
    }

    /**
     * Get all registered lobbies
     * @returns An array of all registered lobbies
     */
    getAllSessions(): GameLobby[] {
        return Array.from(this.lobbies.values());
    }
}
