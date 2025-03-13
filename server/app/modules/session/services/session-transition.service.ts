import { LiveSessionFactory } from '@app/modules/live-session/services/live-session-factory.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { TimerService } from '@app/modules/live-session/services/timer.service';
import { isCompleteParticipant } from '@app/modules/session/models/participants';
import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';

import { AccessCodeService } from './access-code.service';
import { SessionRegistryService } from './session-registry.service';

/**
 * Service for handling the transition from waiting room to live game session
 *
 * This service bridges the gap between the session module and live-session module,
 * ensuring proper handoff of session data and room management.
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
     * @returns boolean indicating if the transition was successful
     */
    async transitionToLiveSession(server: Server, roomId: string): Promise<boolean> {
        try {
            const lobby = this.sessionRegistry.getSession(roomId);
            if (!lobby) {
                this.logger.error(`Cannot transition non-existent lobby: ${roomId}`);
                return false;
            }
            const completePlayers = lobby.players.filter(isCompleteParticipant);
            if (completePlayers.length < lobby.maxPlayers) {
                this.logger.error(
                    `Not enough complete players to start game in lobby: ${roomId}. ` +
                        `Need at least ${lobby.maxPlayers} players, but got ${completePlayers.length}`,
                );
                return false;
            }
            const participantsInitialState = completePlayers.map((player) => ({
                id: player.id,
                name: player.name,
                avatar: player.avatar,
                attributeModifier: player.attributeModifier,
                attributes: player.attributes,
            }));

            const liveSession = await this.liveSessionFactory.createLiveSession({
                roomId,
                gameTemplateId: lobby.gameTemplateId,
                hostId: lobby.hostId,
                participantsInitialState,
            });

            if (!liveSession) {
                this.logger.error(`Failed to create live session for room: ${roomId}`);
                return false;
            }

            const registered = this.liveSessionOrchestrator.addSession(liveSession);
            if (!registered) {
                this.logger.error(`Failed to register live session for channel: ${roomId}`);
                return false;
            }

            const timerStarted = this.timerService.startTimer(roomId);
            if (!timerStarted) {
                this.logger.warn(`Failed to start timer for channel: ${roomId}`);
            }

            this.logger.log(`Successfully transitioned lobby ${roomId} to live session`);
            return true;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error transitioning to live session: ${errorMessage}`);
            return false;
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
}
