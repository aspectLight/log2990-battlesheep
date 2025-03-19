import { GameLobby } from '@app/modules/live-session/models/lobby';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class SessionRegistryService {
    private readonly logger = new Logger(SessionRegistryService.name);
    private readonly lobbies = new Map<string, GameLobby>();

    registerSession(channelId: string, lobby: GameLobby): void {
        this.logger.log(`Registering lobby ${channelId}`);
        this.lobbies.set(channelId, lobby);
    }

    getSession(channelId: string): GameLobby | undefined {
        return this.lobbies.get(channelId);
    }

    deleteSession(channelId: string): boolean {
        this.logger.log(`Deleting lobby ${channelId}`);
        return this.lobbies.delete(channelId);
    }

    sessionExists(channelId: string): boolean {
        return this.lobbies.has(channelId);
    }

    getAllSessions(): GameLobby[] {
        return Array.from(this.lobbies.values());
    }
}
