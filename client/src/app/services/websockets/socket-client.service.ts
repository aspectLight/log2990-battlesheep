import { Injectable, OnDestroy } from '@angular/core';
import { SOCKET_ERROR_MESSAGES } from '@app/constants/network-errors.constants';
import { SOCKET_CONFIG, SOCKET_EVENTS } from '@app/constants/network-socket.constants';
import { EventPayloadMap } from '@common/dto/index';
import { BehaviorSubject, from, Observable, Subject } from 'rxjs';
import { catchError, distinctUntilChanged, map, shareReplay, takeUntil } from 'rxjs/operators';
import { io, Socket } from 'socket.io-client';

@Injectable({
    providedIn: 'root',
})
export class SocketClientService implements OnDestroy {
    private socket?: Socket;
    private readonly socketId$ = new BehaviorSubject<string | null>(null);

    isSocketAlive(): boolean {
        return this.socket?.connected ?? false;
    }

    connect(): void {
        if (this.socket) {
            return;
        }

        this.socket = io(SOCKET_CONFIG.url, SOCKET_CONFIG.options);

        this.socket.on(SOCKET_EVENTS.connect, () => {
            this.updateSocketId();
        });

        this.socket.on(SOCKET_EVENTS.disconnect, () => {
            this.socketId$.next(null);
        });

        this.updateSocketId();
    }

    disconnect(): void {
        this.socket?.disconnect();
        this.socket = undefined;
        this.socketId$.next(null);
    }

    ngOnDestroy(): void {
        this.disconnect();
        this.socketId$.complete();
    }

    /**
     * Safely listen to a socket event with error handling
     * @param event The event to listen to
     * @param handler The callback function to handle the event data
     */
    on<E extends keyof EventPayloadMap>(event: E, handler: (payload: EventPayloadMap[E]) => void): void {
        this.ensureConnection();

        this.socket?.on(event as string, (payload: EventPayloadMap[E]) => {
            try {
                handler(payload);
            } catch (err) {
                throw new Error(SOCKET_ERROR_MESSAGES.processFailure(String(event), err));
            }
        });
    }

    send<E extends keyof EventPayloadMap, R = unknown>(event: E, payload: unknown, callback?: (response: R) => void): void {
        this.ensureConnection();

        if (callback) {
            this.socket?.emit(event as string, payload, callback);
        } else {
            this.socket?.emit(event as string, payload);
        }
    }

    sendObservable<E extends keyof EventPayloadMap, T = unknown, R = unknown>(event: E, payload: T, destroySignal$?: Subject<void>): Observable<R> {
        this.ensureConnection();

        const observable = from(
            new Promise<R>((resolve) => {
                this.send(event, payload, (response: R) => {
                    resolve(response);
                });
            }),
        ).pipe(
            catchError((error) => {
                throw new Error(SOCKET_ERROR_MESSAGES.eventFailure(String(event), error));
            }),
        );

        return destroySignal$ ? observable.pipe(takeUntil(destroySignal$)) : observable;
    }

    createState<T>(initialValue?: T): BehaviorSubject<T | undefined> {
        return new BehaviorSubject<T | undefined>(initialValue);
    }

    select<T, R>(state$: BehaviorSubject<T | undefined>, selector: (state: T | undefined) => R, destroySignal$?: Subject<void>): Observable<R> {
        const observable = state$.pipe(map(selector), distinctUntilChanged(), shareReplay(1));

        return destroySignal$ ? observable.pipe(takeUntil(destroySignal$)) : observable;
    }

    getSocketId(): string | undefined {
        return this.socket?.id;
    }

    getSocketId$(destroySignal$?: Subject<void>): Observable<string | null> {
        this.ensureConnection();

        const observable = this.socketId$.asObservable();
        return destroySignal$ ? observable.pipe(takeUntil(destroySignal$)) : observable;
    }

    registerPlayerWithRoom(channelId: string, playerId: string): void {
        if (!this.isSocketAlive()) {
            return;
        }

        this.socket?.emit(SOCKET_EVENTS.joinRoom, { channelId, playerId });
    }

    joinRoom(roomId: string): void {
        if (!this.isSocketAlive()) {
            return;
        }

        this.socket?.emit(SOCKET_EVENTS.joinRoom, roomId);
    }

    private ensureConnection(): void {
        if (!this.socket) {
            this.connect();
        }
    }

    private updateSocketId(): void {
        const id = this.socket?.id;
        if (id) {
            this.socketId$.next(id);
        }
    }
}
