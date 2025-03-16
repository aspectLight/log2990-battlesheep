import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';

import { GameLobby } from '@app/modules/live-session/models/lobby';

/**
 * Service responsible for cleaning up disconnected or ghost players from game sessions
 */
@Injectable()
export class PlayerCleanupService {
    private readonly logger = new Logger(PlayerCleanupService.name);

    cleanupGhostPlayers(lobby: GameLobby, server: Server, context: string): boolean {
        const activePlayers = lobby.players.filter((player) => {
            if (player.id === lobby.hostId) return true;

            const socket = server.sockets.sockets.get(player.id);
            return socket !== undefined;
        });

        if (activePlayers.length < lobby.players.length) {
            this.logger.log(
                `[${context}] Found ${lobby.players.length - activePlayers.length} ghost players in room ${lobby.channelId}. ` +
                    'Cleaning up player list.',
            );

            lobby.players = activePlayers;

            const updatedPlayerIds = lobby.players.map((p) => p.id).join(', ');
            this.logger.log(
                `[${context}] Room ${lobby.channelId} updated state - players: ${lobby.players.length}/${lobby.maxPlayers}, ` +
                    `player IDs: [${updatedPlayerIds}]`,
            );

            return true;
        }

        return false;
    }
}
