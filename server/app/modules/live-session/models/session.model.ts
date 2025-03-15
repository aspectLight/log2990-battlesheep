import { GameSize } from '@common/enums/game-size.enum';
import { Subject } from 'rxjs';
import { ParticipantInitialState, SessionParticipant } from './participant.model';
import { WorldMap } from './world-map.model';

/**
 * @interface SessionCreationParams
 * @description Parameters required to initialize a new game session
 */
export interface SessionCreationParams {
    /** @property Unique room identifier */
    readonly roomId: string;
    /** @property Reference to the game template */
    readonly gameTemplateId: string;
    /** @property Identifier of the session creator */
    readonly hostId: string;
    /** @property Initial data for all participants */
    readonly participantsInitialState: ParticipantInitialState[];
}

/**
 * @interface SessionConfig
 * @description Configuration settings for a game session
 */
export interface SessionConfig {
    /** @property Dimensions of the game world */
    readonly size: GameSize;
    /** @property Maximum number of participants */
    numberOfPlayers: number;
}

/**
 * @interface SessionState
 * @description Runtime state of an active game session
 */
export interface SessionState {
    /** @property ID of player whose turn is active */
    currentTurnPlayerId: string;
    /** @property ID of player who will go next (null if end of round) */
    nextPlayerId: string | null;
    /** @property Seconds remaining in current turn */
    turnTimeRemaining: number;
    /** @property Number of connected participants */
    activeParticipantCount: number;
}

/**
 * @interface LiveSessionParams
 * @description Parameters for creating a live session
 */
export interface LiveSessionParams {
    /** @property Unique communication channel ID */
    readonly channelId: string;
    /** @property Identifier of the session host */
    readonly hostId: string;
    /** @property Session configuration settings */
    readonly config: SessionConfig;
    /** @property Current session runtime state */
    readonly state: SessionState;
    /** @property All session participants */
    readonly participants: SessionParticipant[];
    /** @property Game world data */
    readonly worldMap: WorldMap;
}

/**
 * @interface LiveSession
 * @description Complete representation of an active game session
 */
export interface LiveSession {
    /** @property Unique communication channel ID */
    readonly channelId: string;
    /** @property Alias for channelId to maintain consistent naming with roomId in other modules */
    readonly roomId: string;
    /** @property Identifier of the session host */
    readonly hostId: string;
    /** @property Session configuration settings */
    config: SessionConfig;
    /** @property Current session runtime state */
    state: SessionState;
    /** @property All session participants */
    participants: SessionParticipant[];
    /** @property Game world data */
    worldMap: WorldMap;
    /** @property Event emitter for game end notification */
    readonly onGameEnd: Subject<void>;
    /** @method to call when the game ends */
    endGame(): void;
}

/**
 * @class LiveSessionImpl
 * @description Implementation of the LiveSession interface
 */
export class LiveSessionImpl implements LiveSession {
    readonly roomId: string;
    readonly onGameEnd = new Subject<void>();
    readonly channelId: string;
    readonly hostId: string;
    config: SessionConfig;
    state: SessionState;
    participants: SessionParticipant[];
    worldMap: WorldMap;

    constructor(params: LiveSessionParams) {
        this.channelId = params.channelId;
        this.roomId = params.channelId; // roomId is an alias for channelId
        this.hostId = params.hostId;
        this.config = params.config;
        this.state = params.state;
        this.participants = params.participants;
        this.worldMap = params.worldMap;
    }

    endGame(): void {
        this.onGameEnd.next();
        this.onGameEnd.complete();
    }
}

/**
 * @interface SessionRegistry
 * @description Lookup table for all active game sessions
 */
export interface SessionRegistry {
    /** @property Map of session channel IDs to their corresponding sessions */
    [channelId: string]: LiveSession;
}
