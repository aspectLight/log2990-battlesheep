/* eslint-disable max-lines */
import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { CharacterCreationParams } from '@app/model/character';
import { LobbyCreationParams } from '@app/model/lobby';
import { CompleteLobbyParticipant } from '@app/model/participants';
import { AdminLeftNotificationDto } from '@common/dto/session/events/admin-left-notification.dto';
import { PlayerKickedNotificationDto } from '@common/dto/session/events/player-kicked-notification.dto';
import { LobbyPlayersChangedEventDto } from '@common/dto/session/events/waiting-room-event.dto';
import { KickPlayerRequestDto } from '@common/dto/session/requests/kick-player.request';
import { WaitingRoomPlayerDto } from '@common/dto/session/waiting-room-player.dto';
import { Observable, Subject, catchError, map, takeUntil, tap, throwError } from 'rxjs';
import { CharacterSessionMapperService } from './character-session-mapper.service';
import { ParticipantMapperService } from './participant-mapper.service';
import { UserRoleService } from './user-role.service';
import { WaitingRoomDtoMapperService } from './waiting-room-dto-mapper.service';
import { SocketClientService } from './websockets/socket-client.service';
import { WaitingRoomSocketService } from './websockets/waiting-room-socket.service';

/**
 * Types of room events that a component might need to react to
 */
export enum RoomEventType {
    AdminLeft = 'admin_left',
    PlayerKicked = 'player_kicked',
    PlayerLeft = 'player_left',
    RoomClosed = 'room_closed',
    ConnectionLost = 'connection_lost',
    GameStarted = 'game_started',
    Error = 'error',
}

/**
 * Interface for room event data
 */
export interface RoomEvent {
    type: RoomEventType;
}

enum WaitingRoomError {
    SocketNotEstablished = 'Socket connection not established',
    RoomNotFound = 'Room not found',
    RoomFull = 'Room is full',
    PlayerAlreadyInRoom = 'Player is already in the room',
    InvalidAccessCode = 'Invalid access code',
    NotAdmin = 'Only admins can perform this action',
    NotEnoughPlayers = 'Not enough players to start the session',
    NotCreator = 'Only creators can perform this action',
    NotParticipant = 'Only participants can perform this action',
    MissingRoomId = 'Room ID is missing',
    UnknownError = 'An unknown error occurred',
}

interface LobbyState {
    readonly players: CompleteLobbyParticipant[];
    readonly currentPlayerId: string | null;
    readonly hostId: string | null;
    readonly roomId: string | null;
    readonly isConnected: boolean;
    readonly accessCode: string | null;
    readonly errorMessage: string | null;
}

@Injectable({
    providedIn: 'root',
})
export class WaitingRoomStateManagerService implements OnDestroy {
    readonly players = computed(() => this.lobbySignal().players);
    readonly currentPlayerId = computed(() => this.lobbySignal().currentPlayerId);
    readonly hostId = computed(() => this.lobbySignal().hostId);
    readonly roomId = computed(() => this.lobbySignal().roomId);
    readonly isConnected = computed(() => this.lobbySignal().isConnected);
    readonly isHost = computed(() => this.currentPlayerId() === this.hostId());
    readonly accessCode = computed(() => this.lobbySignal().accessCode);
    readonly errorMessage = computed(() => this.lobbySignal().errorMessage);

    // Observable for room events that components can subscribe to
    readonly roomEvents$: Observable<RoomEvent>;

    private readonly lobbySignal = signal<LobbyState>({
        players: [],
        currentPlayerId: null,
        hostId: null,
        roomId: null,
        isConnected: false,
        accessCode: null,
        errorMessage: null,
    });

    private readonly waitingRoomSocket = inject(WaitingRoomSocketService);
    private readonly participantMapper = inject(ParticipantMapperService);
    private readonly characterMapper = inject(CharacterSessionMapperService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly socketClient = inject(SocketClientService);
    private readonly dtoMapper = inject(WaitingRoomDtoMapperService);
    private readonly roomEventsSubject = new Subject<RoomEvent>();
    private readonly destroy$ = new Subject<void>();

    constructor() {
        this.roomEvents$ = this.roomEventsSubject.asObservable();

        this.waitingRoomSocket
            .onPlayersChanged()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event) => this.updatePlayers(event));

        this.waitingRoomSocket
            .onPlayerLeftNotification()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event) => this.handlePlayerLeft(event));

        this.waitingRoomSocket
            .onAdminLeftNotification()
            .pipe(takeUntil(this.destroy$))
            .subscribe(() => this.handleAdminLeft());

        this.waitingRoomSocket
            .onPlayerKickedNotification()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event) => this.handlePlayerKicked(event));

        this.socketClient
            .getSocketId$()
            .pipe(takeUntil(this.destroy$))
            .subscribe((socketId) => {
                if (socketId) {
                    this.lobbySignal.update((state) => ({ ...state, currentPlayerId: socketId }));
                }
            });
    }

    createRoom(params: LobbyCreationParams): Observable<void> {
        const roleError = this.validateCreatorRole();
        if (roleError) return roleError;

        this.userRoleService.setCreator();
        this.clearErrorMessage();

        const [socketId, socketError] = this.validateSocketId();
        if (socketError) return socketError;

        this.lobbySignal.update((state) => ({ ...state, hostId: socketId }));
        const request = this.characterMapper.mapLobbyParamsToCreateRoomRequest(params);

        return this.waitingRoomSocket.createRoom(request).pipe(
            takeUntil(this.destroy$),
            tap((response) => {
                if (response.roomId) {
                    this.socketClient.registerPlayerWithRoom(response.roomId, socketId);
                    this.lobbySignal.update((state) => ({
                        ...state,
                        roomId: response.roomId,
                        accessCode: response.roomId,
                        isConnected: true,
                    }));
                } else {
                    throw new Error(WaitingRoomError.UnknownError);
                }
            }),
            catchError((error) => {
                this.setErrorMessage(error.message || WaitingRoomError.UnknownError);
                return throwError(() => error);
            }),
            map(() => undefined),
        );
    }

    joinRoom(roomId: string): Observable<void> {
        const roleError = this.validateParticipantRole();
        if (roleError) return roleError;

        this.userRoleService.setParticipant();
        this.clearErrorMessage();

        const [socketId, socketError] = this.validateSocketId();
        if (socketError) return socketError;

        return this.waitingRoomSocket.joinRoom({ roomId, accessCode: roomId }).pipe(
            takeUntil(this.destroy$),
            tap((response) => {
                if (response.isJoined) {
                    this.socketClient.registerPlayerWithRoom(roomId, socketId);
                    this.lobbySignal.update((state) => ({
                        ...state,
                        roomId,
                        currentPlayerId: socketId,
                        hostId: response.hostId ?? null,
                        isConnected: true,
                        accessCode: roomId,
                    }));

                    if (response.players && response.players.length > 0) {
                        this.updatePlayersFromEvent(response.players);
                    }
                } else {
                    const errorMessage = response.reason ?? WaitingRoomError.UnknownError;
                    this.setErrorMessage(errorMessage);
                    throw new Error(errorMessage);
                }
            }),
            catchError((error) => {
                this.setErrorMessage(error.message || WaitingRoomError.UnknownError);
                return throwError(() => error);
            }),
            map(() => undefined),
        );
    }

    leaveRoom(roomId: string): Observable<void> {
        this.clearErrorMessage();

        const [socketId, socketError] = this.validateSocketId();
        if (socketError) return socketError;

        return new Observable<void>((subscriber) => {
            try {
                this.waitingRoomSocket.leaveRoom({ roomId, playerId: socketId });
                this.resetRoomState();
                subscriber.next();
                subscriber.complete();
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : WaitingRoomError.UnknownError;
                this.setErrorMessage(errorMessage);
                subscriber.error(error);
            }
        });
    }

    completeCharacterCreation(params: CharacterCreationParams): Observable<void> {
        if (!this.userRoleService.isParticipant() && !this.userRoleService.isCreator()) {
            this.setErrorMessage(WaitingRoomError.NotParticipant);
            return throwError(() => new Error(WaitingRoomError.NotParticipant));
        }

        this.userRoleService.setParticipant();
        this.clearErrorMessage();

        const [roomId, roomError] = this.validateRoomId();
        if (roomError) return roomError;

        const request = {
            roomId,
            playerName: params.name,
            playerAvatar: params.avatar,
            attributeModifier: params.attributeModifier,
            attributes: params.attributes,
        };

        return this.waitingRoomSocket.completeCharacterCreation(request).pipe(
            takeUntil(this.destroy$),
            tap((response) => {
                if (response.isJoined) {
                    const socketId = this.socketClient.getSocketId();
                    if (socketId) {
                        this.lobbySignal.update((state) => ({
                            ...state,
                            hostId: response.hostId ?? state.hostId,
                            isConnected: true,
                        }));
                        if (socketId === response.hostId) {
                            this.userRoleService.setCreator();
                        }
                    }
                } else {
                    const errorMessage = response.reason ?? WaitingRoomError.UnknownError;
                    this.setErrorMessage(errorMessage);
                    throw new Error(errorMessage);
                }
            }),
            catchError((error) => {
                this.setErrorMessage(error.message || WaitingRoomError.UnknownError);
                return throwError(() => error);
            }),
            map(() => undefined),
        );
    }

    startLiveSession(roomId: string): Observable<void> {
        this.clearErrorMessage();

        const roleError = this.validateCreatorRole();
        if (roleError) return roleError;

        return this.waitingRoomSocket.startLiveSession(roomId).pipe(
            takeUntil(this.destroy$),
            tap((response) => {
                if (!response.success) {
                    const errorMessage = response.reason ?? WaitingRoomError.UnknownError;
                    this.setErrorMessage(errorMessage);
                    throw new Error(errorMessage);
                }
            }),
            catchError((error) => {
                this.setErrorMessage(error.message || WaitingRoomError.UnknownError);
                return throwError(() => error);
            }),
            map(() => undefined),
        );
    }

    kickPlayer(playerId: string): Observable<void> {
        const roleError = this.validateCreatorRole();
        if (roleError) return roleError;

        this.clearErrorMessage();

        const [roomId, roomError] = this.validateRoomId();
        if (roomError) return roomError;

        const [, socketError] = this.validateSocketId();
        if (socketError) return socketError;

        const request: KickPlayerRequestDto = { roomId, playerId };

        return this.waitingRoomSocket.kickPlayer(request).pipe(
            takeUntil(this.destroy$),
            tap((response) => {
                if (!response.success) {
                    this.setErrorMessage(WaitingRoomError.UnknownError);
                    throw new Error(WaitingRoomError.UnknownError);
                }
            }),
            catchError((error) => {
                this.setErrorMessage(error.message || WaitingRoomError.UnknownError);
                return throwError(() => error);
            }),
            map(() => undefined),
        );
    }

    updateRoomState(roomId: string, playerId: string, hostId: string): void {
        this.clearErrorMessage();

        const socketId = this.socketClient.getSocketId();
        if (!socketId) {
            this.setErrorMessage(WaitingRoomError.SocketNotEstablished);
            throw new Error(WaitingRoomError.SocketNotEstablished);
        }

        this.lobbySignal.update((state) => ({
            ...state,
            roomId,
            currentPlayerId: socketId,
            hostId: socketId === hostId ? socketId : hostId,
            isConnected: true,
        }));

        if (socketId === hostId) {
            this.userRoleService.setCreator();
        } else {
            this.userRoleService.setParticipant();
        }
    }

    resetRoomState(): void {
        this.lobbySignal.update((state) => ({
            ...state,
            players: [],
            currentPlayerId: state.currentPlayerId,
            hostId: null,
            roomId: null,
            isConnected: false,
            accessCode: null,
            errorMessage: null,
        }));
        this.userRoleService.setParticipant();
    }

    setConnectionStatus(isConnected: boolean): void {
        this.lobbySignal.update((state) => ({ ...state, isConnected }));
    }

    setErrorMessage(message: string): void {
        this.lobbySignal.update((state) => ({ ...state, errorMessage: message }));
    }

    clearErrorMessage(): void {
        this.lobbySignal.update((state) => ({ ...state, errorMessage: null }));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.roomEventsSubject.complete();
    }

    private validateCreatorRole(): Observable<never> | null {
        if (!this.userRoleService.isCreator()) {
            this.setErrorMessage(WaitingRoomError.NotCreator);
            return throwError(() => new Error(WaitingRoomError.NotCreator));
        }
        return null;
    }

    private validateParticipantRole(): Observable<never> | null {
        if (!this.userRoleService.isParticipant()) {
            this.setErrorMessage(WaitingRoomError.NotParticipant);
            return throwError(() => new Error(WaitingRoomError.NotParticipant));
        }
        return null;
    }

    private validateSocketId(): [string, Observable<never>] | [string, null] {
        const socketId = this.socketClient.getSocketId();
        if (!socketId) {
            this.emitErrorEvent(WaitingRoomError.SocketNotEstablished);
            return ['', throwError(() => new Error(WaitingRoomError.SocketNotEstablished))];
        }
        return [socketId, null];
    }

    private validateRoomId(): [string, Observable<never>] | [string, null] {
        const roomId = this.roomId();
        if (!roomId) {
            this.emitErrorEvent(WaitingRoomError.MissingRoomId);
            return ['', throwError(() => new Error(WaitingRoomError.MissingRoomId))];
        }
        return [roomId, null];
    }

    private handlePlayerLeft(event: AdminLeftNotificationDto): void {
        if ('playerId' in event && event.playerId === this.currentPlayerId()) {
            this.resetRoomState();

            // Emit player left event when the current player is kicked
            this.roomEventsSubject.next({
                type: RoomEventType.PlayerLeft,
            });
        }

        if ('players' in event && Array.isArray(event.players)) {
            this.updatePlayersFromEvent(event.players);
        }
    }

    private handleAdminLeft(): void {
        this.resetRoomState();

        this.roomEventsSubject.next({
            type: RoomEventType.AdminLeft,
        });
    }

    private handlePlayerKicked(event: PlayerKickedNotificationDto): void {
        if (event.playerId === this.currentPlayerId()) {
            this.resetRoomState();

            this.roomEventsSubject.next({
                type: RoomEventType.PlayerKicked,
            });
            return;
        }

        if (this.hostId() === event.playerId) {
            this.resetRoomState();

            this.roomEventsSubject.next({
                type: RoomEventType.RoomClosed,
            });
            return;
        }

        if (event.players && event.players.length > 0) {
            this.updatePlayersFromEvent(event.players);
        }
    }

    /**
     * Updates the players list from waiting room DTOs received in events
     * @param players The player DTOs received from server events
     */
    private updatePlayersFromEvent(players: WaitingRoomPlayerDto[]): void {
        if (!players || !Array.isArray(players) || players.length === 0) {
            return;
        }

        const [socketId, socketError] = this.validateSocketId();
        if (socketError) return;

        const participantDtos = this.dtoMapper.convertWaitingRoomPlayersToParticipants(players);

        const updatedPlayers = this.participantMapper.mapParticipantsList(participantDtos, socketId, socketId === this.hostId());

        this.lobbySignal.update((state) => ({ ...state, players: updatedPlayers }));
    }

    /**
     * Updates players from the LobbyPlayersChangedEventDto
     */
    private updatePlayers(event: LobbyPlayersChangedEventDto): void {
        if (!event.participants || !Array.isArray(event.participants)) {
            return;
        }

        const [socketId, socketError] = this.validateSocketId();
        if (socketError) return;

        const participantDtos = this.dtoMapper.convertLobbyEventToParticipants(event);

        const players = this.participantMapper.mapParticipantsList(participantDtos, socketId, socketId === this.hostId());

        this.lobbySignal.update((state) => ({ ...state, players }));
    }

    /**
     * Emit an error event for components to handle
     * @param errorMessage The error message
     * @param data Optional additional data
     */
    private emitErrorEvent(errorMessage: string): void {
        this.setErrorMessage(errorMessage);

        this.roomEventsSubject.next({
            type: RoomEventType.Error,
        });
    }
}
