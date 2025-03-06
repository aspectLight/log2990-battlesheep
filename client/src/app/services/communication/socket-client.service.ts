import { Injectable } from '@angular/core';
import { EventPayloadMap } from '@app/shared/events';
import { io, Socket } from 'socket.io-client';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class SocketClientService {
    private socket?: Socket;

    isSocketAlive(): boolean {
        return this.socket?.connected ?? false;
    }

    connect(): void {
        if (this.socket?.connected) {
            return;
        }
        this.socket = io(environment.serverUrl, {
            transports: ['websocket'],
            upgrade: false,
        });
    }

    disconnect(): void {
        this.socket?.disconnect();
        this.socket = undefined;
    }

    on<E extends keyof EventPayloadMap>(event: E, callback: (payload: EventPayloadMap[E]) => void): void {
        if (!this.socket) {
            this.connect();
        }

        this.socket?.on(event as string, (payload: EventPayloadMap[E]) => {
            callback(payload);
        });
    }

    send<E extends keyof EventPayloadMap, R = unknown>(event: E, payload?: EventPayloadMap[E], callback?: (response: R) => void): void {
        if (!this.socket) {
            this.connect();
        }

        if (callback) {
            this.socket?.emit(event as string, payload, callback);
        } else {
            this.socket?.emit(event as string, payload);
        }
    }
}
