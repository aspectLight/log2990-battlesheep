import { isCompleteParticipant } from '@app/modules/live-session/models/participants';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { AccessCodeService } from '@app/modules/live-session/services/access-code.service';
import { LiveSessionFactory } from '@app/modules/live-session/services/live-session-factory.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { TimerService } from '@app/modules/live-session/services/timer.service';
import { GameInitializationResponseDto, LiveSessionDto } from '@common/dto/live-session/responses/game-init.response.dto';
import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';

/**
 * Service for handling the transition from waiting room to live game session
 *
 * This service bridges the gap between the session module and live-session module,
 * ensuring proper handoff of session data and room management.
 *
 * Placed in a separate module to break circular dependencies.
 */
@Injectable()
export class SessionTransitionService {
    private readonly logger = new Logger(SessionTransitionService.name);

    constructor(
        private readonly sessionRegistry: SessionRegistryService,
        private readonly accessCodeService: AccessCodeService,
        private readonly liveSessionFactory: LiveSessionFactory,
        private readonly liveSessionOrchestrator: LiveSessionOrchestrator,
        private readonly timerService: TimerService,
    ) {}

    /**
     * Transitions a waiting room session to a live game session
     *
     * @param server - Socket.IO server instance
     * @param roomId - ID of the room to transition
     * @returns boolean indicating if the transition was successful, and the initialization data to be broadcast
     */
    async transitionToLiveSession(server: Server, roomId: string): Promise<{ success: boolean; initResponse?: GameInitializationResponseDto }> {
        try {
            this.logger.log(`==== BEGINNING TRANSITION TO LIVE SESSION FOR ROOM ${roomId} ====`);

            const lobby = this.sessionRegistry.getSession(roomId);
            if (!lobby) {
                this.logger.error(`Cannot transition non-existent lobby: ${roomId}`);
                return { success: false };
            }

            this.logger.log(`Lobby found for ${roomId}: host=${lobby.hostId}, maxPlayers=${lobby.maxPlayers}, totalPlayers=${lobby.players.length}`);

            const completePlayers = lobby.players.filter(isCompleteParticipant);
            this.logger.log(`Complete players: ${completePlayers.length}/${lobby.players.length}`);

            if (completePlayers.length < 2) {
                this.logger.error(
                    `Not enough complete players to start game in lobby: ${roomId}. ` + `Need at least 2 players, but got ${completePlayers.length}`,
                );
                return { success: false };
            }

            this.logger.log(`Creating live session with ${completePlayers.length} participants`);
            this.logger.log(`Player IDs: ${completePlayers.map((p) => p.id).join(', ')}`);

            const participantsInitialState = completePlayers.map((player) => ({
                id: player.id,
                name: player.name,
                avatar: player.avatar,
                attributeModifier: player.attributeModifier,
                attributes: player.attributes,
            }));

            this.logger.log(`Calling liveSessionFactory.createLiveSession for room ${roomId}`);
            const liveSession = await this.liveSessionFactory.createLiveSession({
                roomId,
                gameTemplateId: lobby.gameTemplateId,
                hostId: lobby.hostId,
                participantsInitialState,
            });

            if (!liveSession) {
                this.logger.error(`Failed to create live session for room: ${roomId}`);
                return { success: false };
            }

            this.logger.log(`Live session created successfully for room: ${roomId}`);
            this.logger.log(`Session details: channelId=${liveSession.roomId}, participants=${liveSession.participants.length}`);

            this.logger.log(`Registering live session with orchestrator for room ${roomId}`);
            const registered = this.liveSessionOrchestrator.addSession(liveSession);
            if (!registered) {
                this.logger.error(`Failed to register live session for channel: ${roomId}`);
                return { success: false };
            }

            this.logger.log(`Live session registered successfully for room: ${roomId}`);

            this.logger.log(`Starting timer for room ${roomId}`);
            const timerStarted = this.timerService.startTimer(roomId);
            if (!timerStarted) {
                this.logger.warn(`Failed to start timer for channel: ${roomId}`);
            } else {
                this.logger.log(`Timer started successfully for room: ${roomId}`);
            }

            // Create initialization response data without broadcasting
            this.logger.log(`Creating initialization response for room ${roomId}`);
            const initResponse: GameInitializationResponseDto = {
                success: true,
                sessionId: roomId,
                liveSession: this.mapToLiveSessionDto(liveSession),
            };
            this.logger.log(`Created initialization response for room ${roomId} with structure: ${JSON.stringify(Object.keys(initResponse))}`);

            // Gather diagnostic information about connected clients
            this.logger.log(`Checking connected sockets for room ${roomId}`);
            const sockets = await server.in(roomId).fetchSockets();
            this.logger.log(`Room ${roomId} has ${sockets.length} connected sockets`);

            if (sockets.length > 0) {
                this.logger.log(`Socket IDs in room: ${sockets.map((s) => s.id).join(', ')}`);
            } else {
                this.logger.error(`No sockets found in room ${roomId}! Broadcasting will fail.`);
            }

            // Check for missing participants
            const participantIds = liveSession.participants.map((p) => p.id);
            const socketIds = sockets.map((s) => s.id);
            const missingParticipants = participantIds.filter((id) => !socketIds.includes(id));

            if (missingParticipants.length > 0) {
                this.logger.warn(`Some participants are not connected: ${missingParticipants.join(', ')}`);
            }

            this.logger.log(`==== SUCCESSFULLY TRANSITIONED LOBBY ${roomId} TO LIVE SESSION ====`);
            return { success: true, initResponse };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error transitioning to live session: ${errorMessage}`);
            this.logger.error(error instanceof Error ? error.stack : 'No stack trace available');
            return { success: false };
        }
    }

    /**
     * Cleans up a waiting room session after game completion
     *
     * @param roomId - ID of the room to clean up
     * @returns boolean indicating if cleanup was successful
     */
    cleanupAfterGameEnd(roomId: string): boolean {
        try {
            this.sessionRegistry.deleteSession(roomId);
            this.liveSessionOrchestrator.removeSession(roomId);
            this.accessCodeService.releaseCode(roomId);
            this.logger.log(`Cleaned up session ${roomId} after game end`);
            return true;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error cleaning up session after game end: ${errorMessage}`);
            return false;
        }
    }

    /**
     * Maps internal LiveSession model to LiveSessionDto for client consumption
     * Makes the mapper function available to other services
     *
     * @param session The internal live session object
     * @returns LiveSessionDto suitable for sending to clients
     */
    getSessionDto(session: LiveSession): LiveSessionDto {
        return this.mapToLiveSessionDto(session);
    }

    /**
     * Maps internal LiveSession model to LiveSessionDto for client consumption
     *
     * @param session The internal live session object
     * @returns LiveSessionDto suitable for sending to clients
     * @private
     */
    private mapToLiveSessionDto(session: LiveSession): LiveSessionDto {
        return {
            channelId: session.roomId,
            hostId: session.hostId,
            config: {
                size: session.config.size,
                numberOfPlayers: session.config.numberOfPlayers,
            },
            state: {
                activePlayerId: session.state.currentTurnPlayerId || session.participants[0]?.id || '',
                currentTurnPlayerId: session.state.currentTurnPlayerId || session.participants[0]?.id || '',
                turnTimeRemaining: session.state.turnTimeRemaining,
                activeParticipantCount: session.participants.filter((p) => !p.hasAbandoned).length,
            },
            participants: session.participants.map((p) => ({
                id: p.id,
                name: p.name,
                avatar: p.avatar,
                spawnPoint: p.spawnPoint,
                attributeModifier: p.attributeModifier,
                attributes: p.attributes,
                maxAttributes: p.maxAttributes,
                combatsWon: p.combatsWon,
                hasAbandoned: p.hasAbandoned,
            })),
            worldMap: {
                size: session.worldMap.size,
                terrain: session.worldMap.terrain,
                objects: session.worldMap.objects,
            },
        };
    }
}
