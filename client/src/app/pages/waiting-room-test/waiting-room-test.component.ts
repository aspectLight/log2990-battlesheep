import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import { WaitingRoomGateway } from '@app/services/gateway/waiting-room.gateway';
import { CreateRoomRequest, JoinRoomRequest } from '@common/dto/events/waiting-room-events';
import { Attribute } from '@common/enums/attribute.enum';
import { Subject } from 'rxjs';

@Component({
    selector: 'app-waiting-room-test',
    template: `
        <div class="test-container">
            <h2>Waiting Room Test Page</h2>
            <div class="connection-status" [class.connected]="isConnected" [class.disconnected]="!isConnected">
                Socket Status: {{ isConnected ? 'Connected' : 'Disconnected' }}
                <div class="socket-info" *ngIf="isConnected">Socket ID: {{ socketId }}</div>
                <button (click)="toggleConnection()">{{ isConnected ? 'Disconnect' : 'Connect' }}</button>
            </div>
            <div class="test-section">
                <h3>Create Room</h3>
                <button (click)="createRoom()" [disabled]="!isConnected">Create Room</button>
            </div>
            <div class="test-section">
                <h3>Join Room</h3>
                <input [(ngModel)]="roomIdToJoin" placeholder="Room ID" [disabled]="!isConnected" />
                <button (click)="joinRoom()" [disabled]="!isConnected">Join Room</button>
            </div>
            <div class="test-section">
                <h3>Leave Room</h3>
                <button (click)="leaveRoom()" [disabled]="!isConnected">Leave Room</button>
            </div>
            <div class="test-section">
                <h3>Verify Access Code</h3>
                <input [(ngModel)]="accessCode" placeholder="Access Code" [disabled]="!isConnected" />
                <button (click)="verifyAccessCode()" [disabled]="!isConnected">Verify Code</button>
            </div>
            <div class="state-display">
                <h3>Current State:</h3>
                <pre>{{ getState() }}</pre>
            </div>
        </div>
    `,
    styles: [
        `
            .test-container {
                padding: 20px;
                max-width: 800px;
                margin: 0 auto;
            }
            .connection-status {
                padding: 10px;
                margin-bottom: 20px;
                border-radius: 4px;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .socket-info {
                font-size: 0.9em;
                opacity: 0.8;
            }
            .connected {
                background-color: #d4edda;
                color: #155724;
            }
            .disconnected {
                background-color: #f8d7da;
                color: #721c24;
            }
            .test-section {
                margin: 20px 0;
                padding: 15px;
                border: 1px solid #ccc;
                border-radius: 4px;
            }
            button {
                margin: 5px;
                padding: 8px 16px;
            }
            button:disabled {
                opacity: 0.6;
                cursor: not-allowed;
            }
            input {
                margin: 5px;
                padding: 8px;
            }
            input:disabled {
                opacity: 0.6;
                cursor: not-allowed;
            }
            .state-display {
                margin-top: 20px;
                padding: 15px;
                background-color: #f5f5f5;
                border-radius: 4px;
            }
            pre {
                white-space: pre-wrap;
                word-wrap: break-word;
            }
        `,
    ],
    standalone: true,
    imports: [CommonModule, FormsModule],
})
export class WaitingRoomTestComponent implements OnInit, OnDestroy {
    roomIdToJoin = '';
    accessCode = '';
    playerId = '';
    currentRoomId = '';
    isConnected = false;
    socketId = '';
    private readonly destroy$ = new Subject<void>();

    constructor(
        private readonly waitingRoomGateway: WaitingRoomGateway,
        private readonly socketClient: SocketClientService,
    ) {
        this.waitingRoomGateway.roomId$.subscribe((roomId) => {
            if (roomId) {
                this.currentRoomId = roomId;
            }
        });
    }

    ngOnInit(): void {
        this.connectSocket();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.disconnectSocket();
    }

    connectSocket(): void {
        this.socketClient.connect();
        this.isConnected = this.socketClient.isSocketAlive();
        this.socketId = this.socketClient['socket']?.id ?? '';
    }

    disconnectSocket(): void {
        this.socketClient.disconnect();
        this.isConnected = false;
        this.socketId = '';
    }

    toggleConnection(): void {
        if (this.isConnected) {
            this.disconnectSocket();
        } else {
            this.connectSocket();
        }
    }

    createRoom(): void {
        if (!this.isConnected) {
            this.logError('Socket not connected');
            return;
        }

        const request: CreateRoomRequest = {
            hostName: 'TestHost',
            hostAvatar: 'test-avatar.png',
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            },
            gameId: '67c734aa622232ae874a32e3',
        };

        this.waitingRoomGateway.createRoom(request).subscribe((result) => {
            this.logInfo('Room created:', result);
            this.playerId = 'host';
        });
    }

    joinRoom(): void {
        if (!this.isConnected) {
            this.logError('Socket not connected');
            return;
        }

        if (!this.roomIdToJoin) {
            this.logError('Room ID is required');
            return;
        }

        const request: JoinRoomRequest = {
            roomId: this.roomIdToJoin,
            playerName: 'TestPlayer',
            playerAvatar: 'test-avatar.png',
            attributeModifier: Attribute.Speed,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            },
        };

        this.waitingRoomGateway.joinRoom(request).subscribe((result) => {
            this.logInfo('Joined room:', result);
            this.playerId = 'player';
        });
    }

    leaveRoom(): void {
        if (!this.isConnected) {
            this.logError('Socket not connected');
            return;
        }

        if (!this.currentRoomId || !this.playerId) {
            this.logError('Not in a room');
            return;
        }

        this.waitingRoomGateway.leaveRoom({ roomId: this.currentRoomId, playerId: this.playerId });
        this.currentRoomId = '';
        this.playerId = '';
    }

    verifyAccessCode(): void {
        if (!this.isConnected) {
            this.logError('Socket not connected');
            return;
        }

        if (!this.accessCode) {
            this.logError('Access code is required');
            return;
        }

        this.waitingRoomGateway.verifyAccessCode(this.accessCode).subscribe((result) => {
            this.logInfo('Access code verification result:', result);
        });
    }

    getState(): string {
        return JSON.stringify(
            {
                socketConnected: this.isConnected,
                socketId: this.socketId,
                currentRoomId: this.currentRoomId,
                playerId: this.playerId,
                roomIdToJoin: this.roomIdToJoin,
                accessCode: this.accessCode,
            },
            null,
            2,
        );
    }

    private logError(message: string, ...args: unknown[]): void {
        // eslint-disable-next-line no-console
        console.error(message, ...args);
    }

    private logInfo(message: string, ...args: unknown[]): void {
        // eslint-disable-next-line no-console
        console.log(message, ...args);
    }
}
