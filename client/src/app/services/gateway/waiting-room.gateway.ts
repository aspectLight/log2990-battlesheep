import { Injectable, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import {
    AccessCodeVerifiedResult,
    CreateRoomRequest,
    JoinRoomRequest,
    LeaveRoomRequest,
    RoomCreatedResult,
    RoomJoinedResult,
    RoomLeftResult,
    VerifyAccessCodeRequest,
    WaitingRoomEvent,
    WaitingRoomPlayerDto,
    WaitingRoomStateDto,
} from '@common/dto/events/waiting-room-events';
import { BehaviorSubject, Observable, Subject, catchError, distinctUntilChanged, from, map, shareReplay, takeUntil, throwError } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WaitingRoomGateway implements OnDestroy {
    private readonly state: BehaviorSubject<WaitingRoomStateDto | undefined>;
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {
        this.state = new BehaviorSubject<WaitingRoomStateDto | undefined>(undefined);
        this.setupSocketListeners();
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

    verifyAccessCode(accessCode: string): Observable<AccessCodeVerifiedResult> {
        const request: VerifyAccessCodeRequest = { accessCode };
        return this.sendSocketEvent<VerifyAccessCodeRequest, AccessCodeVerifiedResult>(WaitingRoomEvent.VerifyAccessCode, request);
    }

    createRoom(request: CreateRoomRequest): Observable<RoomCreatedResult> {
        return this.sendSocketEvent<CreateRoomRequest, RoomCreatedResult>(WaitingRoomEvent.CreateRoom, request, (result) => {
            this.updateState({
                roomId: result.roomId,
                isHost: true,
                players: [result.player],
            });
        });
    }

    joinRoom(request: JoinRoomRequest): Observable<RoomJoinedResult> {
        return this.sendSocketEvent<JoinRoomRequest, RoomJoinedResult>(WaitingRoomEvent.JoinRoom, request, (result) => {
            if (result.isJoined && result.players) {
                this.updateState({
                    roomId: request.roomId,
                    players: result.players,
                    isHost: false,
                });
            }
        });
    }

    leaveRoom(request: LeaveRoomRequest): Observable<RoomLeftResult> {
        return this.sendSocketEvent<LeaveRoomRequest, RoomLeftResult>(WaitingRoomEvent.LeaveRoom, request, () => {
            this.resetState();
        });
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.state.complete();
    }

    resetState(): void {
        this.state.next(undefined);
    }

    private sendSocketEvent<TRequest, TResponse>(
        event: WaitingRoomEvent,
        request: TRequest,
        onSuccess?: (response: TResponse) => void,
        clientCallback?: (response: TResponse) => void,
    ): Observable<TResponse> {
        return from(
            new Promise<TResponse>((resolve) => {
                this.socketClient.send(event, request, (response: TResponse) => {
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
            } catch (err) {
                this.logError('Error handling room left event', err);
            }
        });
    }

    private setupRoomEndedListener(): void {
        this.socketClient.on(WaitingRoomEvent.RoomEnded, () => {
            try {
                this.resetState();
            } catch (err) {
                this.logError('Error handling room ended event', err);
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
        };
    }

    private logError(message: string, error: unknown): void {
        // eslint-disable-next-line no-console
        console.error(message, error);
    }
}
