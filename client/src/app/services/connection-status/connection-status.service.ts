import { inject, Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

import { CONNECTION_ERROR_MESSAGES } from '@app/constants/network-errors.constants';
import { SOCKET_CONNECTION_TIMEOUTS } from '@app/constants/network-socket.constants';
import { ConnectionState } from '@app/enums/session.enum';
import { ConnectionStatus } from '@app/interfaces/session/connection.interface';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';

@Injectable({
    providedIn: 'root',
})
export class ConnectionStatusService implements OnDestroy {
    private readonly connectionStatus$ = new BehaviorSubject<ConnectionStatus>({
        state: ConnectionState.Connecting,
    });
    private readonly socketClient = inject(SocketClientService);
    private readonly destroy$ = new Subject<void>();
    private socketConnectionTimeout: number | null = null;

    ngOnDestroy(): void {
        this.clearSocketConnectionTimeout();
        this.destroy$.next();
        this.destroy$.complete();
        this.connectionStatus$.complete();
    }

    reconnectToSocketServer(): void {
        this.connectionStatus$.next({ state: ConnectionState.Connecting });
        this.initializeSocketConnection();
    }

    isSocketConnected(): boolean {
        return this.socketClient.isSocketAlive();
    }

    getConnectionStatus(): Observable<ConnectionStatus> {
        return this.connectionStatus$.asObservable();
    }

    getSocketId(): string | null {
        const socketId = this.socketClient.getSocketId();
        return socketId || null;
    }

    private initializeSocketConnection(): void {
        this.clearSocketConnectionTimeout();

        try {
            if (this.socketClient.isSocketAlive()) {
                this.connectionStatus$.next({ state: ConnectionState.Connected });
                return;
            }

            this.connectionStatus$.next({ state: ConnectionState.Connecting });
            this.socketClient.connect();

            this.socketConnectionTimeout = window.setTimeout(() => this.checkSocketConnectionStatus(), SOCKET_CONNECTION_TIMEOUTS.connectionAttempt);
        } catch (error) {
            this.handleSocketConnectionFailure();
        }
    }

    private checkSocketConnectionStatus(): void {
        if (this.socketClient.isSocketAlive()) {
            this.connectionStatus$.next({ state: ConnectionState.Connected });
        } else {
            this.handleSocketConnectionFailure();
        }
    }

    private clearSocketConnectionTimeout(): void {
        if (this.socketConnectionTimeout !== null) {
            window.clearTimeout(this.socketConnectionTimeout);
            this.socketConnectionTimeout = null;
        }
    }

    private handleSocketConnectionFailure(): void {
        const errorMessage = CONNECTION_ERROR_MESSAGES.connectionFailure;
        this.connectionStatus$.next({
            state: ConnectionState.Disconnected,
            errorMessage,
        });
    }
}
