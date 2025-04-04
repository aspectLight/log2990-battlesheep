import { GameStateEventType } from '@app/modules/live-session/events/event-types';
import { isCompleteParticipant } from '@app/modules/live-session/guards/participant-completion.guard';
import { ParticipantInitialState, SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { AccessCodeService } from '@app/modules/live-session/services/access-code/access-code.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionFactory } from '@app/modules/live-session/services/live-session-factory/live-session-factory.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { TimerService } from '@app/modules/live-session/services/timer/timer.service';
import { tryCatch } from '@app/modules/live-session/utils/async-utils';
import { GameInitializationResponseDto, LiveSessionDto, SessionParticipantDto, SessionStateDto } from '@common/dtos/game-event.dto';
import { Inject, Injectable } from '@nestjs/common';
import { Server } from 'socket.io';

interface TransitionResult {
    readonly success: boolean;
    readonly initResponse?: GameInitializationResponseDto;
}

@Injectable()
export class SessionTransitionService {
    @Inject()
    private readonly sessionRegistry: SessionRegistryService;

    @Inject()
    private readonly liveSessionFactory: LiveSessionFactory;

    @Inject()
    private readonly liveSessionOrchestrator: LiveSessionOrchestrator;

    @Inject()
    private readonly accessCodeService: AccessCodeService;

    @Inject()
    private readonly timerService: TimerService;

    @Inject()
    private readonly eventBus: EventBusService;

    async transitionToLiveSession(server: Server, roomId: string): Promise<TransitionResult> {
        const result = await tryCatch(this.executeTransition(server, roomId));

        if (result.error) {
            return { success: false };
        }

        return result.data;
    }

    async cleanupAfterGameEnd(roomId: string): Promise<boolean> {
        const result = await tryCatch(this.executeCleanup(roomId));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    getSessionDto(session: LiveSession): LiveSessionDto {
        return this.mapToLiveSessionDto(session);
    }

    private async executeTransition(server: Server, roomId: string): Promise<TransitionResult> {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) return { success: false };

        lobby.isInLiveMode = true;
        const completePlayers = lobby.players.filter(isCompleteParticipant);

        if (completePlayers.length < 2) {
            return { success: false };
        }

        const liveSession = await this.createLiveSession(roomId, lobby.gameTemplateId, lobby.hostId, completePlayers);
        if (!liveSession) return { success: false };

        const registered = this.liveSessionOrchestrator.addSession(liveSession);
        if (!registered) return { success: false };

        this.timerService.startTimer(roomId);
        await this.verifyRoomConnections(server, roomId);

        const initResponse: GameInitializationResponseDto = {
            success: true,
            sessionId: roomId,
            liveSession: this.mapToLiveSessionDto(liveSession),
        };

        this.eventBus.emit(GameStateEventType.GameSessionInitialized, { channelId: roomId });

        return { success: true, initResponse };
    }

    private async createLiveSession(
        roomId: string,
        gameTemplateId: string,
        hostId: string,
        completePlayers: CompleteLobbyParticipant[],
    ): Promise<LiveSession | null> {
        const participantsInitialState: ParticipantInitialState[] = completePlayers.map((player) => ({
            id: player.id,
            name: player.name,
            avatar: player.avatar,
            attributeModifier: player.attributeModifier,
            attributes: player.attributes,
        }));

        return this.liveSessionFactory.createLiveSession({
            roomId,
            gameTemplateId,
            hostId,
            participantsInitialState,
        });
    }

    private async verifyRoomConnections(server: Server, roomId: string): Promise<void> {
        await server.in(roomId).fetchSockets();
    }

    private async executeCleanup(roomId: string): Promise<boolean> {
        this.sessionRegistry.deleteSession(roomId);
        this.liveSessionOrchestrator.removeSession(roomId);
        this.accessCodeService.releaseCode(roomId);
        return true;
    }

    private mapToLiveSessionDto(session: LiveSession): LiveSessionDto {
        const currentPlayerId = session.state.currentTurnPlayerId || session.participants[0]?.id || '';

        return {
            channelId: session.roomId,
            hostId: session.hostId,
            config: {
                size: session.config.size,
                numberOfPlayers: session.config.numberOfPlayers,
            },
            state: this.createSessionStateDto(session, currentPlayerId),
            participants: this.mapParticipantsToDto(session),
            worldMap: {
                size: session.worldMap.size,
                terrain: session.worldMap.terrain,
                objects: session.worldMap.objects,
            },
        };
    }

    private createSessionStateDto(session: LiveSession, currentPlayerId: string): SessionStateDto {
        return {
            activePlayerId: currentPlayerId,
            currentTurnPlayerId: currentPlayerId,
            turnTimeRemaining: session.state.turnTimeRemaining,
            activeParticipantCount: session.participants.filter((p) => !p.hasAbandoned).length,
        };
    }

    private mapParticipantsToDto(session: LiveSession): SessionParticipantDto[] {
        return session.participants.map((p: SessionParticipant) => ({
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
        }));
    }
}
