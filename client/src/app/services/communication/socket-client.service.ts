import { Injectable } from '@angular/core';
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

    on<T>(event: string, action: (data: T) => void): void {
        if (!this.socket) {
            throw new Error('Socket not connected');
        }
        this.socket.on(event, action);
    }

    send<T>(event: string, data?: T): void {
        if (!this.socket) {
            throw new Error('Socket not connected');
        }
        this.socket.emit(event, data);
    }
}
