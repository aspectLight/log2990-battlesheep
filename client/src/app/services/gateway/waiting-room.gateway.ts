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
    VerifyAccessCodeRequest,
    WaitingRoomEvent,
    WaitingRoomPlayerDto,
    WaitingRoomStateDto,
    WatchRoomRequest,
} from '@common/dto/events/waiting-room-events';
import { BehaviorSubject, catchError, distinctUntilChanged, from, map, Observable, shareReplay, Subject, takeUntil, throwError } from 'rxjs';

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

    constructor(private readonly socketClient: SocketClientService) {
        this.state = new BehaviorSubject<WaitingRoomStateDto | undefined>(undefined);
        this.setupSocketListeners();
        this.initializeCurrentPlayerId();
    }

    get roomId$(): Observable<string | undefined> {
        return this.state.pipe(
            map((state) => state?.roomId),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get players$(): Observable<WaitingRoomPlayerDto[]> {
        return this.state.pipe(
            map((state) => state?.players ?? []),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get isHost$(): Observable<boolean> {
        return this.state.pipe(
            map((state) => state?.isHost ?? false),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get hostId$(): Observable<string | undefined> {
        return this.state.pipe(
            map((state) => state?.hostId),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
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

    verifyAccessCode(accessCode: string): Observable<AccessCodeVerifiedResult> {
        const request: VerifyAccessCodeRequest = { accessCode };
        return this.sendSocketEvent<VerifyAccessCodeRequest, AccessCodeVerifiedResult>(WaitingRoomEvent.VerifyAccessCode, request);
    }

    createRoom(request: CreateRoomRequest): Observable<RoomCreatedResult> {
        // eslint-disable-next-line no-console
        console.log('createRoom', request);
        return this.sendSocketEvent<CreateRoomRequest, RoomCreatedResult>(WaitingRoomEvent.CreateRoom, request, (result) => {
            this.updateState({
                roomId: result.roomId,
                isHost: true,
                players: [result.player],
                hostId: result.player.id,
            });
        });
    }

    joinRoom(request: JoinRoomRequest): Observable<RoomJoinedResult> {
        // eslint-disable-next-line no-console
        console.log('joinRoom', request);
        return this.sendSocketEvent<JoinRoomRequest, RoomJoinedResult>(WaitingRoomEvent.JoinRoom, request, (result) => {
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
        return this.sendSocketEvent<LeaveRoomRequest, RoomLeftResult>(WaitingRoomEvent.LeaveRoom, request, () => {
            this.resetState();
        });
    }

    removePlayer(roomId: string, playerId: string, adminId: string): Observable<PlayerRemovedResult> {
        const request: RemovePlayerRequest = { roomId, playerId, adminId };
        return this.sendSocketEvent<RemovePlayerRequest, PlayerRemovedResult>(WaitingRoomEvent.RemovePlayer, request);
    }

    watchRoom(roomId: string): Observable<RoomStatusResult> {
        const request: WatchRoomRequest = { roomId };
        return this.sendSocketEvent<WatchRoomRequest, RoomStatusResult>(WaitingRoomEvent.WatchRoom, request);
    }

    getRoomPlayers(roomId: string): Observable<RoomPlayersInfoResult> {
        const request: GetRoomPlayersRequest = { roomId };
        return this.sendSocketEvent<GetRoomPlayersRequest, RoomPlayersInfoResult>(WaitingRoomEvent.GetRoomPlayers, request);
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

    private sendSocketEvent<TRequest, TResponse>(
        event: WaitingRoomEvent,
        request: TRequest,
        onSuccess?: (response: TResponse) => void,
        clientCallback?: (response: TResponse) => void,
    ): Observable<TResponse> {
        return from(
            new Promise<TResponse>((resolve) => {
                this.socketClient.send(event as string, request, (response: TResponse) => {
                    if (onSuccess) {
                        onSuccess(response);
                    }
                    if (clientCallback) {
                        clientCallback(response);
                    }
                    resolve(response);
                });
            }),
        ).pipe(
            catchError((error) => {
                this.logError(`Error in ${event}`, error);
                return throwError(() => error);
            }),
        );
    }

    private setupSocketListeners(): void {
        this.setupRoomJoinedListener();
        this.setupRoomLeftListener();
        this.setupRoomEndedListener();
        this.setupRoomStatusUpdatedListener();
        this.setupPlayerRemovedListener();
    }

    private setupRoomJoinedListener(): void {
        this.socketClient.on(WaitingRoomEvent.RoomJoined, (result: RoomJoinedResult) => {
            try {
                if (result.isJoined && result.players) {
                    // eslint-disable-next-line no-console
                    console.log('[WaitingRoomGateway] Room joined event received:', {
                        playersCount: result.players.length,
                        players: result.players.map((p) => p.name),
                    });
                    this.updateState({ players: result.players });

                    // Emit the event to subscribers
                    this._roomJoined$.next(result);
                }
            } catch (err) {
                this.logError('Error handling room joined event', err);
            }
        });
    }

    private setupRoomLeftListener(): void {
        this.socketClient.on(WaitingRoomEvent.RoomLeft, (result: RoomLeftResult) => {
            try {
                // eslint-disable-next-line no-console
                console.log('[WaitingRoomGateway] Room left event received:', {
                    playersCount: result.players.length,
                    players: result.players.map((p) => p.name),
                });
                this.updateState({ players: result.players });

                // Emit the event to subscribers
                this._roomLeft$.next(result);
            } catch (err) {
                this.logError('Error handling room left event', err);
            }
        });
    }

    private setupRoomEndedListener(): void {
        this.socketClient.on(WaitingRoomEvent.RoomEnded, (result: RoomEndedResult) => {
            try {
                // eslint-disable-next-line no-console
                console.log('[WaitingRoomGateway] Room ended event received:', {
                    reason: result?.reason,
                });

                // Emit the reason to subscribers
                if (result?.reason) {
                    // If the player was removed by admin, log this specifically
                    if (result.reason === RoomEndReason.PlayerRemoved) {
                        // eslint-disable-next-line no-console
                        console.log('[WaitingRoomGateway] Player was removed by admin');
                    }

                    this._roomEnded$.next(result.reason);
                }

                this.resetState();
            } catch (err) {
                this.logError('Error handling room ended event', err);
            }
        });
    }

    private setupRoomStatusUpdatedListener(): void {
        this.socketClient.on(WaitingRoomEvent.RoomStatusUpdated, (result: RoomStatusResult) => {
            try {
                // eslint-disable-next-line no-console
                console.log('[WaitingRoomGateway] Room status updated event received:', {
                    isActive: result?.isActive,
                    isFull: result?.isFull,
                    reason: result?.reason,
                });

                // Emit the status update to subscribers
                this._roomStatusUpdated$.next(result);

                // If room is ended or disabled, also emit a room ended event
                if (!result.isActive && result.reason) {
                    this._roomEnded$.next(result.reason);
                }
            } catch (err) {
                this.logError('Error handling room status updated event', err);
            }
        });
    }

    private setupPlayerRemovedListener(): void {
        this.socketClient.on(WaitingRoomEvent.PlayerRemoved, (result: PlayerRemovedResult) => {
            try {
                if (result.success) {
                    // eslint-disable-next-line no-console
                    console.log('[WaitingRoomGateway] Player removed event received:', {
                        playerId: result.playerId,
                        playersCount: result.players.length,
                        players: result.players.map((p) => p.name),
                    });
                    this.updateState({ players: result.players });

                    // Emit the event to subscribers
                    this._playerRemoved$.next(result);

                    // If we are the removed player, reset our state and emit room ended
                    const currentPlayerId = this.currentPlayerId.getValue();
                    if (currentPlayerId === result.playerId) {
                        // eslint-disable-next-line no-console
                        console.log('[WaitingRoomGateway] Current player was removed by admin - resetting state');
                        this.resetState();
                        this._roomEnded$.next(RoomEndReason.PlayerRemoved);
                    }
                }
            } catch (err) {
                this.logError('Error handling player removed event', err);
            }
        });
    }

    private updateState(partialState: Partial<WaitingRoomStateDto>): void {
        const currentState = this.state.value ?? this.createEmptyState();
        this.state.next({
            ...currentState,
            ...partialState,
        });
    }

    private createEmptyState(): WaitingRoomStateDto {
        return {
            roomId: undefined,
            players: [],
            isHost: false,
            hostId: '',
        };
    }

    private logError(message: string, error: unknown): void {
        // eslint-disable-next-line no-console
        console.error(message, error);
    }
}
