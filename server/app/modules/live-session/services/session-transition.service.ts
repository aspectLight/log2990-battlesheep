import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { LiveSessionDto } from '@common/dtos/game-event.dto';
import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';
import { LiveSessionFactory } from './live-session-factory.service';
import { PlayerMovementFacadeService } from './player-movement-facade.service';
import { SessionDependencies } from './session-dependencies.service';
import { TimerService } from './timer.service';

// Helper function to check if a participant is complete
function isCompleteParticipant(participant: LobbyParticipant): participant is CompleteLobbyParticipant {
    return 'name' in participant && 'avatar' in participant && 'attributeModifier' in participant && 'attributes' in participant;
}

/**
 * Service responsible for handling transitions between waiting room and live game session
 */
@Injectable()
export class SessionTransitionService {
    private readonly logger: Logger = new Logger(SessionTransitionService.name);

    constructor(
        private readonly dependencies: SessionDependencies,
        private readonly liveSessionFactory: LiveSessionFactory,
        private readonly playerMovementFacade: PlayerMovementFacadeService,
        private readonly timerService: TimerService,
    ) {}

    /**
     * Attempts to transition a game lobby to a live session.
     * @param server Socket.io server instance
     * @param channelId The channel ID for the game lobby
     * @returns A promise that resolves to the result of the transition
     */
    async transitionToLiveSession(server: Server, channelId: string): Promise<{ success: boolean; initResponse?: LiveSessionDto }> {
        this.logger.log(`Attempting to transition lobby ${channelId} to live session`);

        // Check if lobby exists
        const lobby = this.dependencies.sessionRegistry.getSession(channelId);
        if (!lobby) {
            this.logger.warn(`Cannot transition non-existent lobby: ${channelId}`);
            return { success: false };
        }

        // Filter for complete players
        const completePlayers = lobby.players.filter(isCompleteParticipant);

        // Ensure enough players
        if (completePlayers.length < 2) {
            this.logger.warn(`Not enough complete players to start game in lobby ${channelId}: ${completePlayers.length}`);
            return { success: false };
        }

        try {
            // Create live session
            const liveSession = await this.liveSessionFactory.createLiveSession({
                roomId: channelId,
                gameTemplateId: lobby.gameTemplateId,
                hostId: lobby.hostId,
                participantsInitialState: completePlayers.map((player) => ({
                    id: player.id,
                    name: player.name,
                    avatar: player.avatar,
                    attributeModifier: player.attributeModifier,
                    attributes: player.attributes,
                })),
            });

            if (!liveSession) {
                this.logger.error(`Failed to create live session for lobby ${channelId}`);
                return { success: false };
            }

            // Register the live session
            const registrationSuccess = this.dependencies.liveSessionOrchestrator.addSession(liveSession);
            if (!registrationSuccess) {
                this.logger.error(`Failed to register live session for lobby ${channelId}`);
                return { success: false };
            }

            // Verify all players are connected
            const connectedPlayers = await this.verifyPlayerConnections(server, channelId);
            if (!connectedPlayers) {
                this.logger.warn(`Not all players are connected in lobby ${channelId}`);
                return { success: false };
            }

            // Calculate initial moves for the first player
            const currentPlayerId = liveSession.state.currentTurnPlayerId;
            const currentPlayer = liveSession.participants.find((p) => p.id === currentPlayerId);

            if (currentPlayer) {
                this.playerMovementFacade.calculatePossibleMovesForPlayer(liveSession.roomId, currentPlayerId);
            }

            // Start turn timer
            this.timerService.startTimer(channelId);

            // Create DTO for client response
            const initResponse = this.mapLiveSessionToDto(liveSession);

            this.logger.log(`Successfully transitioned lobby ${channelId} to live session`);
            return { success: true, initResponse };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error during transition for lobby ${channelId}: ${errorMessage}`);
            return { success: false };
        }
    }

    /**
     * Cleans up resources after a game ends.
     * @param channelId The channel ID for the game session
     * @returns Whether cleanup was successful
     */
    cleanupAfterGameEnd(channelId: string): boolean {
        try {
            this.logger.log(`Cleaning up resources for ended game: ${channelId}`);
            this.dependencies.sessionRegistry.deleteSession(channelId);
            this.dependencies.liveSessionOrchestrator.removeSession(channelId);
            this.dependencies.accessCodeService.releaseCode(channelId);
            return true;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Failed to clean up after game end for channel ${channelId}: ${errorMessage}`);
            return false;
        }
    }

    /**
     * Gets DTO representation of a live session
     * @param session Live session
     * @returns DTO for the session
     */
    getSessionDto(session: LiveSession): LiveSessionDto {
        return this.mapLiveSessionToDto(session);
    }

    /**
     * Verifies that all players in a lobby are connected.
     * @param server Socket.io server instance
     * @param channelId The channel ID for the game lobby
     * @returns Promise that resolves to whether all players are connected
     */
    private async verifyPlayerConnections(server: Server, channelId: string): Promise<boolean> {
        try {
            const lobby = this.dependencies.sessionRegistry.getSession(channelId);
            if (!lobby) return false;

            const sockets = await server.in(channelId).fetchSockets();
            const connectedIds = sockets.map((socket) => socket.id);

            // Check if all players have an active connection
            return lobby.players.every((player) => connectedIds.includes(player.id));
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error verifying player connections for ${channelId}: ${errorMessage}`);
            return false;
        }
    }

    /**
     * Maps a live session to its DTO representation.
     * @param liveSession The live session to map
     * @returns The DTO representation
     */
    private mapLiveSessionToDto(liveSession: LiveSession): LiveSessionDto {
        const currentPlayerId = liveSession.state.currentTurnPlayerId || liveSession.participants[0]?.id || '';
        const possiblePositions = this.playerMovementFacade.calculatePossibleMovesForPlayer(liveSession.roomId, currentPlayerId);

        return {
            channelId: liveSession.roomId,
            hostId: liveSession.hostId,
            config: {
                size: liveSession.config.size,
                numberOfPlayers: liveSession.config.numberOfPlayers,
            },
            state: {
                activePlayerId: currentPlayerId,
                currentTurnPlayerId: currentPlayerId,
                turnTimeRemaining: liveSession.state.turnTimeRemaining,
                activeParticipantCount: liveSession.participants.filter((p) => !p.hasAbandoned).length,
                possiblePositions,
            },
            participants: liveSession.participants.map((p) => ({
                id: p.id,
                name: p.name,
                avatar: p.avatar,
                spawnPoint: p.spawnPoint,
                attributeModifier: p.attributeModifier,
                attributes: p.attributes,
                maxAttributes: p.maxAttributes,
                combatsWon: p.combatsWon,
                hasAbandoned: p.hasAbandoned,
                actionsPerRound: p.actionsPerRound,
            })),
            worldMap: {
                size: liveSession.worldMap.size,
                terrain: liveSession.worldMap.terrain,
                objects: liveSession.worldMap.objects,
            },
        };
    }
}
