import { Injectable } from '@angular/core';
import { EventPayloadMap } from '@common/dto/events';
import { io, Socket } from 'socket.io-client';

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
        this.socket = io('http://localhost:3000', {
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

    send<E extends keyof EventPayloadMap, R = unknown>(event: E, payload: unknown, callback?: (response: R) => void): void {
        if (!this.socket) {
            this.connect();
        }

        if (callback) {
            this.socket?.emit(event as string, payload, callback);
        } else {
            this.socket?.emit(event as string, payload);
        }
    }

    getSocketId(): string | undefined {
        return this.socket?.id;
    }
}
