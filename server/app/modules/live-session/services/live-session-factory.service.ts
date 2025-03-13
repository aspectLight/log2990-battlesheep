import { Game } from '@app/modules/game/models/game.schema';
import { GAME_SESSION_CONSTANTS } from '@app/modules/live-session/constants/game-session.constants';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { GameTemplate } from '@app/modules/live-session/models/game-template.model';
import { ParticipantInitialState, SessionParticipant } from '@app/modules/live-session/models/participant.model';
import {
    LiveSession,
    LiveSessionImpl,
    LiveSessionParams,
    SessionConfig,
    SessionCreationParams,
    SessionState,
} from '@app/modules/live-session/models/session.model';
import { WorldMap, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { Attribute } from '@common/enums/attribute.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

/**
 * Service responsible for creating live game sessions
 * Handles the process of:
 * - Loading game templates from database
 * - Creating initialized game sessions
 * - Setting up spawn points and player states
 */
@Injectable()
export class LiveSessionFactory {
    private readonly logger = new Logger(LiveSessionFactory.name);

    constructor(@InjectModel(Game.name) private readonly gameModel: Model<Game>) {}

    /**
     * Creates a new live game session from a template and initialization parameters
     * @param params Configuration parameters for session creation
     * @returns Initialized live session or null if creation failed
     */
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

    /**
     * Fetches game template from database
     * @param templateId ID of the game template to fetch
     * @returns Game template or null if not found
     */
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

    /**
     * Extracts valid spawn points from game objects
     * @param items Array of world objects to check for spawn points
     * @returns Array of valid spawn point coordinates
     */
    private extractValidSpawnPoints(items: readonly WorldObject[]): GridCoordinate[] {
        return items.filter((item) => item.type === ItemType.SpawnPoint).map((item) => item.position);
    }

    /**
     * Assembles a complete live session from parameters and template
     * @param params Session creation parameters
     * @param gameTemplate Game template with map data
     * @param spawnPoints Available spawn points
     * @returns Fully initialized live session
     */
    private assembleLiveSession(params: SessionCreationParams, gameTemplate: GameTemplate, spawnPoints: readonly GridCoordinate[]): LiveSession {
        const { hostId, roomId: channelId, participantsInitialState } = params;

        const config = this.createSessionConfig(gameTemplate.size, participantsInitialState.length);

        // Initialize participants first so we can determine the next player
        const participants = this.initializeParticipants(participantsInitialState, [...spawnPoints]);

        // Determine the next player (second player after the first)
        const firstPlayerId = participantsInitialState[0].id;
        const nextPlayerId = this.determineNextPlayerId(participants, firstPlayerId);

        // Create initial state with the determined next player
        const state = this.createInitialState(firstPlayerId, participantsInitialState.length, nextPlayerId);

        const worldMap: WorldMap = {
            size: gameTemplate.size,
            terrain: gameTemplate.tiles,
            objects: gameTemplate.items,
        };

        // Create session parameters
        const sessionParams: LiveSessionParams = {
            channelId,
            hostId,
            config,
            state,
            participants,
            worldMap,
        };

        // Use the new implementation class
        const liveSession = new LiveSessionImpl(sessionParams);

        this.logger.log(`Created new LiveSession with channelId: ${params.roomId}`);
        return liveSession;
    }

    /**
     * Determines the next player ID based on current participants
     * @param participants List of participants in the session
     * @param currentPlayerId ID of the current player
     * @returns ID of the next player or null if no valid next player
     */
    private determineNextPlayerId(participants: SessionParticipant[], currentPlayerId: string): string | null {
        if (participants.length <= 1) {
            return null;
        }

        const currentPlayerIndex = participants.findIndex((p) => p.id === currentPlayerId);
        if (currentPlayerIndex === -1) {
            return participants[0].id;
        }

        // Find the next non-abandoned player in sequence
        for (let i = 1; i <= participants.length; i++) {
            const nextIndex = (currentPlayerIndex + i) % participants.length;
            const nextPlayer = participants[nextIndex];
            if (!nextPlayer.hasAbandoned) {
                return nextPlayer.id;
            }
        }

        return null;
    }

    /**
     * Creates initial session state
     * @param firstPlayerId ID of the first player to take a turn
     * @param participantCount Total number of participants
     * @param nextPlayerId ID of the next player to take a turn
     * @returns Initial session state
     */
    private createInitialState(firstPlayerId: string, participantCount: number, nextPlayerId: string | null): SessionState {
        return {
            currentTurnPlayerId: firstPlayerId,
            nextPlayerId,
            turnTimeRemaining: GAME_SESSION_CONSTANTS.defaultTurnTimeSeconds,
            activeParticipantCount: participantCount,
        };
    }

    /**
     * Creates session configuration
     * @param size Game world size
     * @param playerCount Number of players in the session
     * @returns Session configuration object
     */
    private createSessionConfig(size: GameSize, playerCount: number): SessionConfig {
        return {
            size,
            numberOfPlayers: playerCount,
        };
    }

    /**
     * Initializes all participants with spawn points and game attributes
     * @param initialStates Initial states for all participants
     * @param availableSpawnPoints Available spawn points to assign
     * @returns Array of initialized participants
     */
    private initializeParticipants(initialStates: readonly ParticipantInitialState[], availableSpawnPoints: GridCoordinate[]): SessionParticipant[] {
        if (initialStates.length === 0) {
            return [];
        }

        return initialStates.map((state) => {
            const spawnPoint = this.assignRandomSpawnPoint(availableSpawnPoints);
            return this.createParticipant(state, spawnPoint);
        });
    }

    /**
     * Assigns and removes a random spawn point from the available list
     * @param spawnPoints Available spawn points
     * @returns Selected spawn point
     */
    private assignRandomSpawnPoint(spawnPoints: GridCoordinate[]): GridCoordinate {
        const randomIndex = Math.floor(Math.random() * spawnPoints.length);
        return spawnPoints.splice(randomIndex, 1)[0];
    }

    /**
     * Creates a participant from initial state
     * @param initialState Initial state for participant
     * @param spawnPoint Assigned spawn point
     * @returns Fully initialized participant
     */
    private createParticipant(initialState: ParticipantInitialState, spawnPoint: GridCoordinate): SessionParticipant {
        const { id, name, avatar, attributeModifier, attributes } = initialState;

        const movementPoints = this.calculateMovementPoints(initialState);
        const maxAttributes = { ...attributes };

        return {
            id,
            name,
            avatar,
            spawnPoint,
            attributeModifier,
            attributes,
            maxAttributes,
            movementPoints,
            position: spawnPoint,
            combatsWon: GAME_SESSION_CONSTANTS.initialCombatsWon,
            hasAbandoned: false,
        };
    }

    /**
     * Calculates movement points based on player's speed attribute
     * Movement points are directly determined by the speed attribute
     *
     * @param initialState Initial state for participant
     * @returns Speed attribute value as movement points
     */
    private calculateMovementPoints(initialState: ParticipantInitialState): number {
        return initialState.attributes[Attribute.Speed];
    }
}
