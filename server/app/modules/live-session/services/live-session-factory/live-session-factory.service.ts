import { Game } from '@app/modules/game/models/game.schema';
import { GAME_SESSION_CONSTANTS } from '@app/modules/live-session/constants/game-session.constants';

import {
    GameTemplate,
    ParticipantSpawnCreationParams,
    ParticipantsWithSpawns,
    SessionPreparationParams,
    StateInitParams,
    WorldMapCreationParams,
    WorldObjectPreparationParams,
} from '@app/modules/live-session/interfaces/game-structure.interfaces';
import { SessionComponents } from '@app/modules/live-session/interfaces/room-management.interfaces';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { ParticipantInitialState, SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession, SessionConfig, SessionCreationParams, SessionState } from '@app/modules/live-session/models/session.model';
import { WorldMap, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { tryCatch } from '@app/modules/live-session/utils/async-utils';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class LiveSessionFactory {
    constructor(@InjectModel(Game.name) private readonly gameModel: Model<Game>) {}

    async createLiveSession(params: SessionCreationParams): Promise<LiveSession | null> {
        const result = await tryCatch(this.executeCreateLiveSession(params));
        return result.error ? null : result.data;
    }

    private async executeCreateLiveSession(params: SessionCreationParams): Promise<LiveSession | null> {
        const gameTemplate = await this.fetchGameTemplate(params.gameTemplateId);
        if (!gameTemplate) {
            return null;
        }

        const spawnPoints = gameTemplate.items.filter((item) => item.type === ItemType.SpawnPoint).map((item) => item.position);
        if (spawnPoints.length < params.participantsInitialState.length) {
            return null;
        }

        const components = this.prepareSessionComponents({
            channelId: params.roomId,
            hostId: params.hostId,
            participantsInitialState: params.participantsInitialState,
            gameTemplate,
            spawnPoints,
        });
        return this.constructLiveSession(components);
    }

    private async fetchGameTemplate(templateId: string): Promise<GameTemplate | null> {
        const result = await tryCatch(this.executeFetchGameTemplate(templateId));
        return result.error ? null : result.data;
    }

    private async executeFetchGameTemplate(templateId: string): Promise<GameTemplate | null> {
        const game = await this.gameModel.findById(templateId).lean().exec();

        const gameTemplate = {
            size: game.size,
            tiles: game.tiles ?? [],
            items: game.items ?? [],
        };

        return !game ? null : gameTemplate;
    }

    private prepareSessionComponents(params: SessionPreparationParams): SessionComponents {
        const { channelId, hostId, participantsInitialState, gameTemplate, spawnPoints } = params;

        const { participants, usedSpawnPoints } = this.createParticipantsWithSpawns({
            initialStates: participantsInitialState,
            availableSpawnPoints: [...spawnPoints],
        });

        const worldObjects = this.prepareWorldObjects({
            gameTemplateItems: gameTemplate.items,
            usedSpawnPoints,
        });

        return {
            channelId,
            hostId,
            config: this.createSessionConfig(gameTemplate.size, participantsInitialState.length),
            state: this.createInitialStateFromParams({
                firstPlayerId: participantsInitialState[0].id,
                participantCount: participantsInitialState.length,
                participants,
            }),
            participants,
            worldMap: this.createWorldMap({
                size: gameTemplate.size,
                terrain: gameTemplate.tiles,
                worldObjects,
            }),
            unusedSpawnPoints: spawnPoints.length - usedSpawnPoints.length,
        };
    }

    private createParticipantsWithSpawns(params: ParticipantSpawnCreationParams): ParticipantsWithSpawns {
        const { initialStates, availableSpawnPoints } = params;

        if (initialStates.length === 0) {
            return { participants: [], usedSpawnPoints: [] };
        }

        const usedSpawnPoints: GridCoordinate[] = [];
        const participants = initialStates.map((state) => {
            const spawnPoint = this.assignRandomSpawnPoint(availableSpawnPoints);
            usedSpawnPoints.push(spawnPoint);
            return this.createParticipant(state, spawnPoint);
        });

        return { participants, usedSpawnPoints };
    }

    private prepareWorldObjects(params: WorldObjectPreparationParams): WorldObject[] {
        const { gameTemplateItems, usedSpawnPoints } = params;

        const filteredItems = this.filterGameItems(gameTemplateItems, usedSpawnPoints);
        const availableItemTypes = this.getAvailableItemTypes(filteredItems);
        const result = this.replaceBonesWithRandomItems(filteredItems, availableItemTypes);
        this.countItemTypeOccurrences(result);

        return result;
    }

    private filterGameItems(gameTemplateItems: WorldObject[], usedSpawnPoints: GridCoordinate[]): WorldObject[] {
        return gameTemplateItems.filter((item) => {
            if (item.type !== ItemType.SpawnPoint) {
                return true;
            }
            return usedSpawnPoints.some((usedPoint) => usedPoint.row === item.position.row && usedPoint.col === item.position.col);
        });
    }

    private getAvailableItemTypes(filteredItems: WorldObject[]): ItemType[] {
        const usedItemTypes = new Set<ItemType>();
        filteredItems.forEach((item) => {
            if (item.type !== ItemType.Random) {
                usedItemTypes.add(item.type);
            }
        });

        return Object.values(ItemType).filter(
            (type) => type !== ItemType.SpawnPoint && type !== ItemType.Flag && !usedItemTypes.has(type) && type !== ItemType.Random,
        );
    }

    private replaceBonesWithRandomItems(filteredItems: WorldObject[], availableItemTypes: ItemType[]): WorldObject[] {
        const availableTypes = [...availableItemTypes];

        return filteredItems.map((item) => {
            if (item.type === ItemType.Random && availableTypes.length > 0) {
                const randomIndex = Math.floor(Math.random() * availableTypes.length);
                const randomType = availableTypes[randomIndex];

                availableTypes.splice(randomIndex, 1);

                return {
                    position: item.position,
                    type: randomType,
                };
            }
            return item;
        });
    }

    private countItemTypeOccurrences(items: WorldObject[]): Map<ItemType, number> {
        const itemTypeCounts = new Map<ItemType, number>();
        items.forEach((item) => {
            // we don't want to use nullish coalescing here because we want to return 0 if the item type is not in the map
            // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
            const count = itemTypeCounts.get(item.type) || 0;
            itemTypeCounts.set(item.type, count + 1);
        });
        return itemTypeCounts;
    }

    private createInitialStateFromParams(params: StateInitParams): SessionState {
        const { firstPlayerId, participantCount, participants } = params;
        const nextPlayerId = this.determineNextPlayerId(participants, firstPlayerId);

        return this.createInitialState(firstPlayerId, participantCount, nextPlayerId);
    }

    private createWorldMap(params: WorldMapCreationParams): WorldMap {
        return {
            size: params.size,
            terrain: params.terrain,
            objects: params.worldObjects,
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

        return liveSession;
    }

    private determineNextPlayerId(participants: SessionParticipant[], currentPlayerId: string): string | null {
        if (participants.length <= 1) return null;

        const currentPlayerIndex = participants.findIndex((p) => p.id === currentPlayerId);
        if (currentPlayerIndex === -1) return participants[0].id;

        const activePlayerCount = participants.filter((p) => !p.hasAbandoned).length;
        if (activePlayerCount <= 1) return null;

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
            inventory: [],
        };
    }
}
