import { CompleteLobbyParticipant, LobbyParticipant } from './participants';

/**
 * @interface GameLobby
 * @description Representation of a pre-game waiting area
 */
export interface GameLobby {
    /** @property Unique communication channel ID */
    readonly channelId: string;
    /** @property Reference to the game template */
    readonly gameTemplateId: string;
    /** @property Identifier of the lobby creator */
    readonly hostId: string;
    /** @property All participants waiting to join */
    players: LobbyParticipant[];
    /** @property Maximum allowed participants */
    readonly maxPlayers: number;
}

/**
 * @interface LobbyCreationParams
 * @description Parameters required to create a new game lobby
 */
export interface LobbyCreationParams {
    /** @property Identifier of the game template to use */
    readonly gameTemplateId: string;
    /** @property Lobby participant */
    readonly participant: CompleteLobbyParticipant;
}
