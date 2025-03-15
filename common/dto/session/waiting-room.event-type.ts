/**
 * @enum WaitingRoomEvent
 * @description Event types for waiting room communication
 */
import { LeaveRoomRequestDto } from '../live-session/requests/leave-room.request.dto';
import { AdminLeftNotificationDto } from './events/admin-left-notification.dto';
import { GameStartedNotificationDto } from './events/game-started-notification.dto';
import { PlayerKickedNotificationDto } from './events/player-kicked-notification.dto';
import { AvailableCharacterEventDto, LobbyPlayersChangedEventDto } from './events/waiting-room-event.dto';
import { CompleteCharacterCreationRequestDto } from './requests/complete-character-creation.request';
import { CreateRoomRequestDto } from './requests/create-room.request';
import { JoinRoomRequestDto } from './requests/join-room.request';
import { KickPlayerRequestDto } from './requests/kick-player.request';
import { StartLiveSessionRequestDto } from './requests/start-live-session.request';
import { VerifyAccessCodeRequestDto } from './requests/verify-access-code.request';
import { PlayerKickedResponse } from './responses/player-kicked.response';
import { RoomCreatedResponse } from './responses/room-created.response';
import { RoomJoinedResponse } from './responses/room-joined.response';
import { StartLiveSessionResponse } from './responses/start-live-session.response';
import { VerifyAccessCodeResponse } from './responses/verify-access-code.response';

/**
 * @enum RoomFailureReason
 * @description Reasons for waiting room operation failures
 */
export enum RoomFailureReason {
    /**
     * The requested room does not exist
     */
    RoomNotFound = 'room_not_found',

    /**
     * The room is at maximum capacity
     */
    RoomFull = 'room_full',

    /**
     * The user is not an admin of the room
     */
    NotAdmin = 'not_admin',

    /**
     * The server encountered an error
     */
    ServerError = 'server_error',

    /**
     * The player is already in the room
     */
    PlayerAlreadyInRoom = 'player_already_in_room',
}

/**
 * @enum StartGameFailureReason
 * @description Reasons for game start failures
 */
export enum StartGameFailureReason {
    /**
     * The requester is not the room admin
     */
    NotAdmin = 'not_admin',

    /**
     * Not enough players to start the game
     */
    NotEnoughPlayers = 'not_enough_players',
}

/**
 * @enum RoomEndReason
 * @description Reasons for a waiting room ending
 */
export enum RoomEndReason {
    /**
     * The host left the room
     */
    HostLeft = 'host_left',

    /**
     * A player left the room voluntarily
     */
    PlayerLeft = 'player_left',

    /**
     * The admin left the room
     */
    AdminLeft = 'admin_left',

    /**
     * A player was kicked from the room
     */
    PlayerKicked = 'player_kicked',
}

export enum WaitingRoomEvent {
    /**
     * Create a new waiting room
     */
    CreateRoom = 'waiting-room:create',

    /**
     * Join an existing waiting room
     */
    JoinRoom = 'waiting-room:join',

    /**
     * Leave a waiting room - only for voluntary player (non-admin) departures
     */
    LeaveRoom = 'waiting-room:leave',

    /**
     * Kick a player from a waiting room - admin only action
     */
    KickPlayer = 'waiting-room:kick-player',

    /**
     * Verify an access code for a waiting room
     */
    VerifyAccessCode = 'waiting-room:verify-access-code',

    /**
     * Notification when a player has left the room voluntarily
     */
    PlayerLeftNotification = 'waiting-room:player-left-notification',

    /**
     * Notification when the admin has left the room
     */
    AdminLeftNotification = 'waiting-room:admin-left-notification',

    /**
     * Notification when a player has been kicked from the room
     */
    PlayerKickedNotification = 'waiting-room:player-kicked-notification',

    /**
     * Complete character creation in a waiting room
     */
    CompleteCharacterCreation = 'waiting-room:complete-character-creation',

    /**
     * Start a game from a waiting room
     */
    StartLiveSession = 'waiting-room:start-live-session',

    /**
     * Notification when a game has been started
     */
    GameStartedNotification = 'waiting-room:game-started-notification',

    /**
     * Notification when available characters/avatars have changed
     */
    AvailableCharactersChanged = 'waiting-room:available-characters-changed',

    /**
     * Notification when the list of players has changed
     */
    PlayersChanged = 'waiting-room:players-changed',
}

/**
 * Waiting Room Socket Event Request Payload Map
 *
 * Maps each waiting room event type to its corresponding request payload DTO.
 * This provides type safety for socket event data handling.
 *
 * @interface
 */
export interface WaitingRoomEventMap {
    /**
     * Payload for room creation requests
     */
    [WaitingRoomEvent.CreateRoom]: CreateRoomRequestDto;

    /**
     * Payload for room join requests
     */
    [WaitingRoomEvent.JoinRoom]: JoinRoomRequestDto;

    /**
     * Payload for room leave requests
     */
    [WaitingRoomEvent.LeaveRoom]: LeaveRoomRequestDto;

    /**
     * Payload for player kick requests
     */
    [WaitingRoomEvent.KickPlayer]: KickPlayerRequestDto;

    /**
     * Payload for access code verification
     */
    [WaitingRoomEvent.VerifyAccessCode]: VerifyAccessCodeRequestDto;

    /**
     * Payload for character creation completion
     */
    [WaitingRoomEvent.CompleteCharacterCreation]: CompleteCharacterCreationRequestDto;

    /**
     * Payload for starting a live session
     */
    [WaitingRoomEvent.StartLiveSession]: StartLiveSessionRequestDto;

    /**
     * Payload for game started notification
     */
    [WaitingRoomEvent.GameStartedNotification]: GameStartedNotificationDto;

    /**
     * Payload for available characters changed events
     */
    [WaitingRoomEvent.AvailableCharactersChanged]: AvailableCharacterEventDto;

    /**
     * Payload for players changed events
     */
    [WaitingRoomEvent.PlayersChanged]: LobbyPlayersChangedEventDto;

    /**
     * Payload for player left notification events
     */
    [WaitingRoomEvent.PlayerLeftNotification]: AdminLeftNotificationDto;

    /**
     * Payload for admin left notification events
     */
    [WaitingRoomEvent.AdminLeftNotification]: AdminLeftNotificationDto;

    /**
     * Payload for player kicked notification events
     */
    [WaitingRoomEvent.PlayerKickedNotification]: PlayerKickedNotificationDto;
}

/**
 * Waiting Room Socket Event Response Payload Map
 *
 * Maps each waiting room event type to its corresponding response payload DTO.
 * This provides type safety for socket event response handling.
 *
 * @interface
 */
export interface WaitingRoomResponseMap {
    /**
     * Response payload for starting a live session
     */
    [WaitingRoomEvent.StartLiveSession]: StartLiveSessionResponse;

    /**
     * Response payload for room creation
     */
    [WaitingRoomEvent.CreateRoom]: RoomCreatedResponse;

    /**
     * Response payload for joining a room
     */
    [WaitingRoomEvent.JoinRoom]: RoomJoinedResponse;

    /**
     * Response payload for kicking a player
     */
    [WaitingRoomEvent.KickPlayer]: PlayerKickedResponse;

    /**
     * Response payload for verifying an access code
     */
    [WaitingRoomEvent.VerifyAccessCode]: VerifyAccessCodeResponse;
}
