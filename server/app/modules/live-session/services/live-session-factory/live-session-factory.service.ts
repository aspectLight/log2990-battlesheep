import { Game } from '@app/modules/game/models/game.schema';
import { GAME_SESSION_CONSTANTS } from '@app/modules/live-session/constants/game-session.constants';
import { GameTemplate } from '@app/modules/live-session/interfaces/game-template.interface';
import { SessionComponents } from '@app/modules/live-session/interfaces/room-creation.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { ParticipantInitialState, SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession, SessionConfig, SessionCreationParams, SessionState } from '@app/modules/live-session/models/session.model';
import { WorldMap } from '@app/modules/live-session/models/world-map.model';
import { tryCatch } from '@app/modules/live-session/utils/async-utils';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class LiveSessionFactory {
    private readonly logger = new Logger(LiveSessionFactory.name);

    constructor(@InjectModel(Game.name) private readonly gameModel: Model<Game>) {}

    async createLiveSession(params: SessionCreationParams): Promise<LiveSession | null> {
        const result = await tryCatch(this.executeCreateLiveSession(params));

        if (result.error) {
            this.logger.error(`Failed to create live session: ${result.error.message}`);
            return null;
        }

        return result.data;
    }

    private async executeCreateLiveSession(params: SessionCreationParams): Promise<LiveSession | null> {
        const gameTemplate = await this.fetchGameTemplate(params.gameTemplateId);
        if (!gameTemplate) {
            this.logger.warn(`Game template not found: ${params.gameTemplateId}`);
            return null;
        }

        const spawnPoints = gameTemplate.items.filter((item) => item.type === ItemType.SpawnPoint).map((item) => item.position);
        if (spawnPoints.length < params.participantsInitialState.length) {
            this.logger.warn(`Not enough spawn points (${spawnPoints.length}) for requested players (${params.participantsInitialState.length})`);
            return null;
        }

        const components = this.prepareSessionComponents(params, gameTemplate, spawnPoints);
        return this.constructLiveSession(components);
    }

    private async fetchGameTemplate(templateId: string): Promise<GameTemplate | null> {
        const result = await tryCatch(this.executeFetchGameTemplate(templateId));

        if (result.error) {
            this.logger.error(`Error fetching game template: ${result.error.message}`);
            return null;
        }

        return result.data;
    }

    private async executeFetchGameTemplate(templateId: string): Promise<GameTemplate | null> {
        const game = await this.gameModel.findById(templateId).lean().exec();
        if (!game) {
            this.logger.warn(`Game template ${templateId} not found`);
            return null;
        }

        return {
            size: game.size,
            tiles: game.tiles || [],
            items: game.items || [],
        };
    }

    private prepareSessionComponents(
        params: SessionCreationParams,
        gameTemplate: GameTemplate,
        spawnPoints: readonly GridCoordinate[],
    ): SessionComponents {
        const { hostId, roomId: channelId, participantsInitialState } = params;

        const config = this.createSessionConfig(gameTemplate.size, participantsInitialState.length);

        const availableSpawnPoints = [...spawnPoints];
        const participants = this.initializeParticipants(participantsInitialState, availableSpawnPoints);
        const usedSpawnPoints = participants.map((participant) => participant.spawnPoint);

        const worldObjects = gameTemplate.items.filter((item) => {
            if (item.type !== ItemType.SpawnPoint) {
                return true;
            }
            return usedSpawnPoints.some((usedPoint) => usedPoint.row === item.position.row && usedPoint.col === item.position.col);
        });

        const firstPlayerId = participantsInitialState[0].id;
        const nextPlayerId = this.determineNextPlayerId(participants, firstPlayerId);
        const state = this.createInitialState(firstPlayerId, participantsInitialState.length, nextPlayerId);

        const worldMap: WorldMap = {
            size: gameTemplate.size,
            terrain: gameTemplate.tiles,
            objects: worldObjects,
        };

        const unusedSpawnPoints = spawnPoints.length - usedSpawnPoints.length;

        return {
            channelId,
            hostId,
            config,
            state,
            participants,
            worldMap,
            unusedSpawnPoints,
        };
    }

    private constructLiveSession(components: SessionComponents): LiveSession {
        const liveSession: LiveSession = {
            channelId: components.channelId,
            roomId: components.channelId,
            hostId: components.hostId,
            config: components.config,
            state: components.state,
            participants: components.participants,
            worldMap: components.worldMap,
        };

        this.logger.log(
            `Created new LiveSession with channelId: ${components.channelId}, removed ${components.unusedSpawnPoints} unused spawn points`,
        );
        return liveSession;
    }

    private determineNextPlayerId(participants: SessionParticipant[], currentPlayerId: string): string | null {
        if (participants.length <= 1) {
            return null;
        }

        const currentPlayerIndex = participants.findIndex((p) => p.id === currentPlayerId);
        if (currentPlayerIndex === -1) {
            return participants[0].id;
        }

        for (let i = 1; i <= participants.length; i++) {
            const nextIndex = (currentPlayerIndex + i) % participants.length;
            const nextPlayer = participants[nextIndex];
            if (!nextPlayer.hasAbandoned) {
                return nextPlayer.id;
            }
        }

        return null;
    }

    private createInitialState(firstPlayerId: string, participantCount: number, nextPlayerId: string | null): SessionState {
        return {
            currentTurnPlayerId: firstPlayerId,
            nextPlayerId,
            turnTimeRemaining: GAME_SESSION_CONSTANTS.defaultTurnTimeSeconds,
            activeParticipantCount: participantCount,
            debugModeEnabled: false,
        };
    }

    private createSessionConfig(size: GameSize, playerCount: number): SessionConfig {
        return {
            size,
            numberOfPlayers: playerCount,
        };
    }

    private initializeParticipants(initialStates: readonly ParticipantInitialState[], availableSpawnPoints: GridCoordinate[]): SessionParticipant[] {
        if (initialStates.length === 0) {
            return [];
        }

        return initialStates.map((state) => {
            const spawnPoint = this.assignRandomSpawnPoint(availableSpawnPoints);
            return this.createParticipant(state, spawnPoint);
        });
    }

    private assignRandomSpawnPoint(spawnPoints: GridCoordinate[]): GridCoordinate {
        const randomIndex = Math.floor(Math.random() * spawnPoints.length);
        return spawnPoints.splice(randomIndex, 1)[0];
    }

    private createParticipant(initialState: ParticipantInitialState, spawnPoint: GridCoordinate): SessionParticipant {
        const { id, name, avatar, attributeModifier, attributes } = initialState;

        const maxAttributes = { ...attributes };

        return {
            id,
            name,
            avatar,
            spawnPoint,
            attributeModifier,
            attributes,
            maxAttributes,
            position: spawnPoint,
            combatsWon: GAME_SESSION_CONSTANTS.initialCombatsWon,
            hasAbandoned: false,
            actionsPerRound: 1,
        };
    }
}
