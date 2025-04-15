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
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class LiveSessionFactory {
    private readonly logger = new Logger(LiveSessionFactory.name);

    constructor(@InjectModel(Game.name) private readonly gameModel: Model<Game>) {}

    async createLiveSession(params: SessionCreationParams): Promise<LiveSession | null> {
        this.logger.log(`Creating live session for room: ${params.roomId}`);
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

        if (result.error) {
            return null;
        }

        return result.data;
    }

    private async executeFetchGameTemplate(templateId: string): Promise<GameTemplate | null> {
        const game = await this.gameModel.findById(templateId).lean().exec();
        if (!game) {
            return null;
        }

        return {
            size: game.size,
            tiles: game.tiles || [],
            items: game.items || [],
        };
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

        this.logger.debug(`Preparing world objects. Total items in template: ${gameTemplateItems.length}`);

        // Étape 1: Filtrer les points de spawn inutilisés
        const filteredItems = gameTemplateItems.filter((item) => {
            if (item.type !== ItemType.SpawnPoint) {
                return true;
            }
            return usedSpawnPoints.some((usedPoint) => usedPoint.row === item.position.row && usedPoint.col === item.position.col);
        });

        this.logger.debug(`Filtered items after spawn point check: ${filteredItems.length}`);

        // Étape 2: Collecter tous les types d'items présents dans le monde (sauf les os)
        const usedItemTypes = new Set<ItemType>();
        filteredItems.forEach((item) => {
            if (item.type !== ItemType.Bone) {
                usedItemTypes.add(item.type);
            }
        });

        this.logger.debug(`Used item types (excluding bones): ${Array.from(usedItemTypes).join(', ')}`);

        // Étape 3: Déterminer les types d'items disponibles pour le remplacement
        const availableItemTypes: ItemType[] = Object.values(ItemType).filter(
            (type) =>
                // Exclure les types spéciaux qui ne doivent pas être utilisés comme remplacements
                type !== ItemType.SpawnPoint && type !== ItemType.Flag && !usedItemTypes.has(type) && type !== ItemType.Bone,
        );

        this.logger.debug(`Available item types for replacement: ${availableItemTypes.join(', ')}`);

        // Compter les os à remplacer
        const boneCount = filteredItems.filter((item) => item.type === ItemType.Bone).length;
        this.logger.log(`Found ${boneCount} bones to replace with random items`);

        if (availableItemTypes.length === 0 && boneCount > 0) {
            this.logger.warn('No available item types for replacement. Bones will remain unchanged.');
        }

        // Étape 4: Remplacer les os par des items aléatoires
        const result = filteredItems.map((item) => {
            if (item.type === ItemType.Bone && availableItemTypes.length > 0) {
                // Prendre un item aléatoire parmi les disponibles
                const randomIndex = Math.floor(Math.random() * availableItemTypes.length);
                const randomType = availableItemTypes[randomIndex];

                this.logger.debug(`Replacing bone at [${item.position.row},${item.position.col}] with ${randomType}`);

                // Retirer le type utilisé de la liste pour garantir l'unicité des items
                availableItemTypes.splice(randomIndex, 1);

                // Créer un nouvel objet avec le type aléatoire
                return {
                    position: item.position,
                    type: randomType,
                };
            }
            return item;
        });

        // Si on n'a pas assez de types distincts pour remplacer tous les os, certains resteront des os
        if (filteredItems.filter((item) => item.type === ItemType.Bone).length > 0) {
            this.logger.warn('Some bones could not be replaced due to lack of unique item types available');
        }

        // Compter les types d'items dans le résultat final pour le logging
        const itemTypeCounts = new Map<ItemType, number>();
        result.forEach((item) => {
            const count = itemTypeCounts.get(item.type) || 0;
            itemTypeCounts.set(item.type, count + 1);
        });

        this.logger.log('Final item distribution:');
        itemTypeCounts.forEach((count, type) => {
            this.logger.log(`- ${type}: ${count}`);
        });

        return result;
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
        if (participants.length <= 1) {
            return null;
        }

        const currentPlayerIndex = participants.findIndex((p) => p.id === currentPlayerId);
        if (currentPlayerIndex === -1) {
            return participants[0].id;
        }

        const activePlayerCount = participants.filter((p) => !p.hasAbandoned).length;

        if (activePlayerCount <= 1) {
            return null;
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
