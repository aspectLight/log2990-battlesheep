import { Injectable, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import {
    AccessCodeVerifiedResult,
    CreateRoomRequest,
    GetRoomPlayersRequest,
    JoinRoomRequest,
    LeaveRoomRequest,
    PlayerRemovedResult,
    RemovePlayerRequest,
    RoomCreatedResult,
    RoomEndedResult,
    RoomEndReason,
    RoomJoinedResult,
    RoomLeftResult,
    RoomPlayersInfoResult,
    RoomStatusResult,
    StartGameRequest,
    StartGameResult,
    VerifyAccessCodeRequest,
    WaitingRoomEvent,
    WaitingRoomPlayerDto,
    WaitingRoomStateDto,
    WatchRoomRequest,
} from '@common/dto/events/waiting-room-events';
import { BehaviorSubject, distinctUntilChanged, map, Observable, shareReplay, Subject, takeUntil } from 'rxjs';

const EMPTY_WAITING_ROOM_STATE: WaitingRoomStateDto = {
    roomId: undefined,
    players: [],
    isHost: false,
    hostId: '',
};

@Injectable({
    providedIn: 'root',
})
export class WaitingRoomGateway implements OnDestroy {
    private readonly state: BehaviorSubject<WaitingRoomStateDto | undefined>;
    private readonly destroy$ = new Subject<void>();
    private readonly currentPlayerId = new BehaviorSubject<string | null>(null);
    private readonly _roomEnded$ = new Subject<RoomEndReason>();
    private readonly _roomStatusUpdated$ = new Subject<RoomStatusResult>();
    private readonly _roomJoined$ = new Subject<RoomJoinedResult>();
    private readonly _roomLeft$ = new Subject<RoomLeftResult>();
    private readonly _playerRemoved$ = new Subject<PlayerRemovedResult>();
    private readonly _gameStarting$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {
        this.state = new BehaviorSubject<WaitingRoomStateDto | undefined>(undefined);
        this.setupSocketListeners();
        this.initializeCurrentPlayerId();
    }

    get roomId$(): Observable<string | undefined> {
        return this.createStateObservable((state) => state?.roomId);
    }

    get players$(): Observable<WaitingRoomPlayerDto[]> {
        return this.createStateObservable((state) => state?.players ?? EMPTY_WAITING_ROOM_STATE.players);
    }

    get isHost$(): Observable<boolean> {
        return this.createStateObservable((state) => state?.isHost ?? false);
    }

    get hostId$(): Observable<string | undefined> {
        return this.createStateObservable((state) => state?.hostId);
    }

    get currentPlayerId$(): Observable<string | null> {
        return this.currentPlayerId.asObservable().pipe(distinctUntilChanged(), shareReplay(1), takeUntil(this.destroy$));
    }

    get roomEnded$(): Observable<RoomEndReason> {
        return this._roomEnded$.asObservable();
    }

    get roomStatusUpdated$(): Observable<RoomStatusResult> {
        return this._roomStatusUpdated$.asObservable();
    }

    get roomJoined$(): Observable<RoomJoinedResult> {
        return this._roomJoined$.asObservable();
    }

    get roomLeft$(): Observable<RoomLeftResult> {
        return this._roomLeft$.asObservable();
    }

    get playerRemoved$(): Observable<PlayerRemovedResult> {
        return this._playerRemoved$.asObservable();
    }

    get gameStarting$(): Observable<void> {
        return this._gameStarting$.asObservable();
    }

    verifyAccessCode(accessCode: string): Observable<AccessCodeVerifiedResult> {
        const request: VerifyAccessCodeRequest = { accessCode };
        return this.socketClient.sendObservable<WaitingRoomEvent, VerifyAccessCodeRequest, AccessCodeVerifiedResult>(
            WaitingRoomEvent.VerifyAccessCode,
            request,
        );
    }

    createRoom(request: CreateRoomRequest): Observable<RoomCreatedResult> {
        return this.socketClient.sendObservable<WaitingRoomEvent, CreateRoomRequest, RoomCreatedResult>(
            WaitingRoomEvent.CreateRoom,
            request,
            (result) => {
                this.updateState({
                    roomId: result.roomId,
                    isHost: true,
                    players: [result.player],
                    hostId: result.player.id,
                });
            },
        );
    }

    joinRoom(request: JoinRoomRequest): Observable<RoomJoinedResult> {
        return this.socketClient.sendObservable<WaitingRoomEvent, JoinRoomRequest, RoomJoinedResult>(WaitingRoomEvent.JoinRoom, request, (result) => {
            if (result.isJoined && result.players) {
                this.updateState({
                    roomId: request.roomId,
                    players: result.players,
                    isHost: false,
                    hostId: result.hostId,
                });
            }
        });
    }

    leaveRoom(request: LeaveRoomRequest): Observable<RoomLeftResult> {
        return this.socketClient.sendObservable<WaitingRoomEvent, LeaveRoomRequest, RoomLeftResult>(WaitingRoomEvent.LeaveRoom, request, () => {
            this.resetState();
        });
    }

    removePlayer(roomId: string, playerId: string, adminId: string): Observable<PlayerRemovedResult> {
        const request: RemovePlayerRequest = { roomId, playerId, adminId };
        return this.socketClient.sendObservable<WaitingRoomEvent, RemovePlayerRequest, PlayerRemovedResult>(WaitingRoomEvent.RemovePlayer, request);
    }

    watchRoom(roomId: string): Observable<RoomStatusResult> {
        const request: WatchRoomRequest = { roomId };
        return this.socketClient.sendObservable<WaitingRoomEvent, WatchRoomRequest, RoomStatusResult>(WaitingRoomEvent.WatchRoom, request);
    }

    getRoomPlayers(roomId: string): Observable<RoomPlayersInfoResult> {
        const request: GetRoomPlayersRequest = { roomId };
        return this.socketClient.sendObservable<WaitingRoomEvent, GetRoomPlayersRequest, RoomPlayersInfoResult>(
            WaitingRoomEvent.GetRoomPlayers,
            request,
            (result) => {
                if (result.players) {
                    this.updateState({
                        roomId,
                        players: result.players,
                        isHost: this.state.value?.isHost ?? false,
                        hostId: this.state.value?.hostId ?? '',
                    });
                }
            },
        );
    }

    startGame(roomId: string): Observable<StartGameResult> {
        const request = { roomId };
        return this.socketClient.sendObservable<WaitingRoomEvent, StartGameRequest, StartGameResult>(WaitingRoomEvent.StartGame, request);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.state.complete();
        this.currentPlayerId.complete();
        this._roomEnded$.complete();
        this._roomStatusUpdated$.complete();
        this._roomJoined$.complete();
        this._roomLeft$.complete();
        this._playerRemoved$.complete();
        this._gameStarting$.complete();
    }

    resetState(): void {
        this.state.next(undefined);
        this.currentPlayerId.next(null);
    }

    private initializeCurrentPlayerId(): void {
        const socketId = this.socketClient.getSocketId();
        if (socketId) {
            this.currentPlayerId.next(socketId);
        }

        this.socketClient.on('connect', () => {
            const newSocketId = this.socketClient.getSocketId();
            if (newSocketId) {
                this.currentPlayerId.next(newSocketId);
            }
        });
    }

    private setupSocketListeners(): void {
        this.setupRoomJoinedListener();
        this.setupRoomLeftListener();
        this.setupRoomEndedListener();
        this.setupRoomStatusUpdatedListener();
        this.setupPlayerRemovedListener();
        this.setupGameStartingListener();
    }

    private setupRoomJoinedListener(): void {
        this.socketClient.on(WaitingRoomEvent.RoomJoined, (result: RoomJoinedResult) => {
            try {
                if (result.isJoined && result.players) {
                    this.updateState({ players: result.players });
                    this._roomJoined$.next(result);
                }
            } catch (err) {
                throw new Error(`Failed to process room joined event: ${err}`);
            }
        });
    }

    private setupRoomLeftListener(): void {
        this.socketClient.on(WaitingRoomEvent.RoomLeft, (result: RoomLeftResult) => {
            try {
                this.updateState({ players: result.players });
                this._roomLeft$.next(result);
            } catch (err) {
                throw new Error(`Failed to process room left event: ${err}`);
            }
        });
    }

    private setupRoomEndedListener(): void {
        this.socketClient.on(WaitingRoomEvent.RoomEnded, (result: RoomEndedResult) => {
            try {
                if (result?.reason) {
                    this._roomEnded$.next(result.reason);
                }
                this.resetState();
            } catch (err) {
                throw new Error(`Failed to process room ended event: ${err}`);
            }
        });
    }

    private setupRoomStatusUpdatedListener(): void {
        this.socketClient.on(WaitingRoomEvent.RoomStatusUpdated, (result: RoomStatusResult) => {
            try {
                this._roomStatusUpdated$.next(result);
                if (!result.isActive && result.reason) {
                    this._roomEnded$.next(result.reason);
                }
            } catch (err) {
                throw new Error(`Failed to process room status updated event: ${err}`);
            }
        });
    }

    private setupPlayerRemovedListener(): void {
        this.socketClient.on(WaitingRoomEvent.PlayerRemoved, (result: PlayerRemovedResult) => {
            try {
                if (result.success) {
                    this.updateState({ players: result.players });
                    this._playerRemoved$.next(result);
                    const currentPlayerId = this.currentPlayerId.getValue();
                    if (currentPlayerId === result.playerId) {
                        this.resetState();
                        this._roomEnded$.next(RoomEndReason.PlayerRemoved);
                    }
                }
            } catch (err) {
                throw new Error(`Failed to process player removed event: ${err}`);
            }
        });
    }

    private setupGameStartingListener(): void {
        this.socketClient.on(WaitingRoomEvent.GameStarting, () => {
            try {
                this._gameStarting$.next();
            } catch (err) {
                throw new Error(`Failed to process game starting event: ${err}`);
            }
        });
    }

    private updateState(partialState: Partial<WaitingRoomStateDto>): void {
        const currentState = this.state.value ?? EMPTY_WAITING_ROOM_STATE;
        this.state.next({
            ...currentState,
            ...partialState,
        });
    }

    private createStateObservable<T>(selector: (state: WaitingRoomStateDto | undefined) => T): Observable<T> {
        return this.state.pipe(map(selector), distinctUntilChanged(), shareReplay(1), takeUntil(this.destroy$));
    }
}
