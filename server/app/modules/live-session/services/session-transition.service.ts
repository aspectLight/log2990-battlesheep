import { isCompleteParticipant } from '@app/modules/live-session/guards/participant-completion.guard';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { LiveSessionFactory } from '@app/modules/live-session/services/live-session-factory.service';
import { PlayerMovementFacadeService } from '@app/modules/live-session/services/player-movement-facade.service';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { TimerService } from '@app/modules/live-session/services/timer.service';
import { GameInitializationResponseDto, LiveSessionDto } from '@common/dtos/game-event.dto';
import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';
@Injectable()
export class SessionTransitionService {
    private readonly logger = new Logger(SessionTransitionService.name);

    constructor(
        private readonly dependencies: SessionDependencies,
        private readonly liveSessionFactory: LiveSessionFactory,
        private readonly playerMovementService: PlayerMovementFacadeService,
        private readonly timerService: TimerService,
    ) {}

    async transitionToLiveSession(server: Server, roomId: string): Promise<{ success: boolean; initResponse?: GameInitializationResponseDto }> {
        try {
            this.logger.log(`==== BEGINNING TRANSITION TO LIVE SESSION FOR ROOM ${roomId} ====`);

            const lobby = this.dependencies.sessionRegistry.getSession(roomId);
            if (!lobby) {
                this.logger.error(`Cannot transition non-existent lobby: ${roomId}`);
                return { success: false };
            }

            lobby.isInLiveMode = true;

            const completePlayers = lobby.players.filter(isCompleteParticipant);
            this.logger.log(`Transitioning lobby ${roomId}: host=${lobby.hostId}, players=${completePlayers.length}/${lobby.players.length}`);

            if (completePlayers.length < 2) {
                this.logger.error(`Not enough players to start game in lobby ${roomId}: need at least 2, got ${completePlayers.length}`);
                return { success: false };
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
                return { success: false };
            }

            const registered = this.dependencies.liveSessionOrchestrator.addSession(liveSession);
            if (!registered) {
                this.logger.error(`Failed to register live session for channel: ${roomId}`);
                return { success: false };
            }

            const timerStarted = this.timerService.startTimer(roomId);
            if (!timerStarted) {
                this.logger.warn(`Failed to start timer for channel: ${roomId}`);
            }

            const initResponse: GameInitializationResponseDto = {
                success: true,
                sessionId: roomId,
                liveSession: this.mapToLiveSessionDto(liveSession),
            };

            const sockets = await server.in(roomId).fetchSockets();

            if (sockets.length === 0) {
                this.logger.error(`No sockets found in room ${roomId}! Broadcasting will fail.`);
            } else {
                const participantIds = liveSession.participants.map((p) => p.id);
                const socketIds = sockets.map((s) => s.id);
                const missingParticipants = participantIds.filter((id) => !socketIds.includes(id));

                if (missingParticipants.length > 0) {
                    this.logger.warn(`Some participants are not connected: ${missingParticipants.join(', ')}`);
                }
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

    cleanupAfterGameEnd(roomId: string): boolean {
        try {
            this.dependencies.sessionRegistry.deleteSession(roomId);
            this.dependencies.liveSessionOrchestrator.removeSession(roomId);
            this.dependencies.accessCodeService.releaseCode(roomId);
            this.logger.log(`Cleaned up session ${roomId} after game end`);
            return true;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error cleaning up session after game end: ${errorMessage}`);
            return false;
        }
    }

    getSessionDto(session: LiveSession): LiveSessionDto {
        return this.mapToLiveSessionDto(session);
    }

    private mapToLiveSessionDto(session: LiveSession): LiveSessionDto {
        const currentPlayerId = session.state.currentTurnPlayerId || session.participants[0]?.id || '';
        const possiblePositions = this.playerMovementService.calculatePossibleMovesForPlayer(session.roomId, currentPlayerId);

        return {
            channelId: session.roomId,
            hostId: session.hostId,
            config: {
                size: session.config.size,
                numberOfPlayers: session.config.numberOfPlayers,
            },
            state: {
                activePlayerId: currentPlayerId,
                currentTurnPlayerId: currentPlayerId,
                turnTimeRemaining: session.state.turnTimeRemaining,
                activeParticipantCount: session.participants.filter((p) => !p.hasAbandoned).length,
                possiblePositions,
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
                actionsPerRound: p.actionsPerRound,
            })),
            worldMap: {
                size: session.worldMap.size,
                terrain: session.worldMap.terrain,
                objects: session.worldMap.objects,
            },
        };
    }
}
