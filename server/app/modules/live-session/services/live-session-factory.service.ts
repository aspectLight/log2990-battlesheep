import { Game } from '@app/modules/game/models/game.schema';
import { GAME_SESSION_CONSTANTS } from '@app/modules/live-session/constants/game-session.constants';
import { GameTemplate } from '@app/modules/live-session/interfaces/game-template.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { ParticipantInitialState, SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession, SessionConfig, SessionCreationParams, SessionState } from '@app/modules/live-session/models/session.model';
import { WorldMap, WorldObject } from '@app/modules/live-session/models/world-map.model';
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
        try {
            const gameTemplate = await this.fetchGameTemplate(params.gameTemplateId);
            if (!gameTemplate) {
                this.logger.warn(`Game template not found: ${params.gameTemplateId}`);
                return null;
            }

            const spawnPoints = this.extractValidSpawnPoints(gameTemplate.items || []);
            if (spawnPoints.length < params.participantsInitialState.length) {
                this.logger.warn(`Not enough spawn points (${spawnPoints.length}) for requested players (${params.participantsInitialState.length})`);
                return null;
            }

            return this.assembleLiveSession(params, gameTemplate, spawnPoints);
        } catch (error) {
            this.logger.error(`Failed to create live session: ${error instanceof Error ? error.message : String(error)}`);
            return null;
        }
    }

    private async fetchGameTemplate(templateId: string): Promise<GameTemplate | null> {
        try {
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
        } catch (error) {
            this.logger.error(`Error fetching game template: ${error instanceof Error ? error.message : String(error)}`);
            return null;
        }
    }

    private extractValidSpawnPoints(items: readonly WorldObject[]): GridCoordinate[] {
        return items.filter((item) => item.type === ItemType.SpawnPoint).map((item) => item.position);
    }

    private assembleLiveSession(params: SessionCreationParams, gameTemplate: GameTemplate, spawnPoints: readonly GridCoordinate[]): LiveSession {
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

        const liveSession: LiveSession = {
            channelId,
            roomId: channelId,
            hostId,
            config,
            state,
            participants,
            worldMap,
        };

        this.logger.log(
            `Created new LiveSession with channelId: ${params.roomId}, removed ${spawnPoints.length - usedSpawnPoints.length} unused spawn points`,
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
