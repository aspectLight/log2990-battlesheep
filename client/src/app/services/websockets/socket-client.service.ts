import { Injectable } from '@angular/core';
import { EventPayloadMap } from '@common/dto/index';
import { BehaviorSubject, from, Observable, Subject } from 'rxjs';
import { catchError, distinctUntilChanged, map, shareReplay, takeUntil } from 'rxjs/operators';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:3000';
const SOCKET_OPTIONS = {
    transports: ['websocket'],
    upgrade: false,
};

@Injectable({
    providedIn: 'root',
})
export class SocketClientService {
    private socket?: Socket;
    private readonly socketId$ = new BehaviorSubject<string | null>(null);

    isSocketAlive(): boolean {
        return this.socket?.connected ?? false;
    }

    connect(): void {
        if (this.socket) {
            return;
        }

        this.socket = io(SOCKET_URL, SOCKET_OPTIONS);

        // Update socket ID when connected
        this.socket.on('connect', () => {
            this.updateSocketId();
        });

        // Reset socket ID when disconnected
        this.socket.on('disconnect', () => {
            this.socketId$.next(null);
        });

        // Initial check in case already connected
        this.updateSocketId();
    }

    disconnect(): void {
        this.socket?.disconnect();
        this.socket = undefined;
        this.socketId$.next(null);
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
                throw new Error(`Failed to process ${String(event)} event: ${err}`);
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

    /**
     * Send data through the socket and return an observable with the response
     * @param event The event name
     * @param payload The data to send
     * @param destroySignal$ Optional Subject for cancellation
     * @returns Observable with the server response
     */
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
                throw new Error(`Socket event '${String(event)}' failed: ${error}`);
            }),
        );

        return destroySignal$ ? observable.pipe(takeUntil(destroySignal$)) : observable;
    }

    /**
     * Create a BehaviorSubject for state management
     * @param initialValue Optional initial value
     * @returns A new BehaviorSubject
     */
    createState<T>(initialValue?: T): BehaviorSubject<T | undefined> {
        return new BehaviorSubject<T | undefined>(initialValue);
    }

    /**
     * Create an observable from a BehaviorSubject with utilities for state selection
     * @param state$ The state BehaviorSubject
     * @param selector Selector function to extract data
     * @param destroySignal$ Optional Subject for cancellation
     * @returns Observable with the selected data
     */
    select<T, R>(state$: BehaviorSubject<T | undefined>, selector: (state: T | undefined) => R, destroySignal$?: Subject<void>): Observable<R> {
        const observable = state$.pipe(map(selector), distinctUntilChanged(), shareReplay(1));

        return destroySignal$ ? observable.pipe(takeUntil(destroySignal$)) : observable;
    }

    /**
     * Get the current socket ID
     * @returns The socket ID or undefined if not connected
     */
    getSocketId(): string | undefined {
        return this.socket?.id;
    }

    /**
     * Get an observable of the socket ID that emits whenever the ID changes
     * @param destroySignal$ Optional Subject for cancellation
     * @returns Observable of the socket ID
     */
    getSocketId$(destroySignal$?: Subject<void>): Observable<string | null> {
        // Ensure we're connected so we attempt to get an ID
        this.ensureConnection();

        const observable = this.socketId$.asObservable();
        return destroySignal$ ? observable.pipe(takeUntil(destroySignal$)) : observable;
    }

    /**
     * Registers a player with a specific game room/channel for disconnection handling
     * @param channelId The channel/room ID the player is joining
     * @param playerId The player's ID
     */
    registerPlayerWithRoom(channelId: string, playerId: string): void {
        if (!this.isSocketAlive()) {
            return;
        }

        // Send the joinRoom event that the server listens for in handleConnection
        this.socket?.emit('joinRoom', { channelId, playerId });
    }

    /**
     * Joins a specific room/channel to receive events for that channel
     * @param roomId The room/channel ID to join
     */
    joinRoom(roomId: string): void {
        if (!this.isSocketAlive()) {
            return;
        }

        this.socket?.emit('joinRoom', roomId);
    }

    private ensureConnection(): void {
        if (!this.socket) {
            this.connect();
        }
    }

    /**
     * Updates the socketId BehaviorSubject with the current socket ID
     */
    private updateSocketId(): void {
        const id = this.socket?.id;
        if (id) {
            this.socketId$.next(id);
        }
    }
}
