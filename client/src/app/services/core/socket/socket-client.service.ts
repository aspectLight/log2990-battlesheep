import { Injectable } from '@angular/core';
import { EventPayloadMap } from '@common/dto/events';
import { catchError, from, Observable } from 'rxjs';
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

    isSocketAlive(): boolean {
        return this.socket?.connected ?? false;
    }

    connect(): void {
        if (this.socket) {
            return;
        }

        this.socket = io(SOCKET_URL, SOCKET_OPTIONS);
    }

    disconnect(): void {
        this.socket?.disconnect();
        this.socket = undefined;
    }

    on<E extends keyof EventPayloadMap>(event: E, callback: (payload: EventPayloadMap[E]) => void): void {
        this.ensureConnection();

        this.socket?.on(event as string, callback);
    }

    send<E extends keyof EventPayloadMap, R = unknown>(event: E, payload: unknown, callback?: (response: R) => void): void {
        this.ensureConnection();

        if (callback) {
            this.socket?.emit(event as string, payload, callback);
        } else {
            this.socket?.emit(event as string, payload);
        }
    }

    sendObservable<E extends keyof EventPayloadMap, T = unknown, R = unknown>(
        event: E,
        payload: T,
        onSuccess?: (response: R) => void,
    ): Observable<R> {
        this.ensureConnection();

        return from(
            new Promise<R>((resolve) => {
                this.send(event, payload, (response: R) => {
                    if (onSuccess) {
                        onSuccess(response);
                    }
                    resolve(response);
                });
            }),
        ).pipe(
            catchError((error) => {
                throw new Error(`Socket event '${String(event)}' failed: ${error}`);
            }),
        );
    }

    getSocketId(): string | undefined {
        return this.socket?.id;
    }

    private ensureConnection(): void {
        if (!this.socket) {
            this.connect();
        }
    }
}
