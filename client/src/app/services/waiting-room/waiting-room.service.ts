import { Injectable, Signal, inject, signal } from '@angular/core';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import { WaitingRoomGateway } from '@app/services/gateway/waiting-room.gateway';
import { PlayerMapper } from '@app/shared/utils/player-mapper';
import { RoomEndReason } from '@common/dto/events/waiting-room-events';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Observable, catchError, map, of } from 'rxjs';

export interface WaitingRoomPlayer {
    id: string;
    name: string;
    avatar: Avatar;
    attributeModifier: Attribute;
    attributes: Record<Attribute, number>;
}

export interface RoomCreationParams {
    hostName: string;
    hostAvatar: Avatar;
    attributeModifier: Attribute;
    attributes: Record<Attribute, number>;
    gameId: string;
}

export interface RoomCreationResult {
    success: boolean;
    roomId?: string;
    player?: WaitingRoomPlayer;
}

@Injectable({
    providedIn: 'root',
})
export class WaitingRoomService {
    private readonly waitingRoomGateway = inject(WaitingRoomGateway);
    private readonly socketClient = inject(SocketClientService);

    private readonly accessCodeSignal = signal<string | null>(null);
    private readonly currentRoomIdSignal = signal<string | null>(null);
    private readonly playersSignal = signal<WaitingRoomPlayer[]>([]);
    private readonly isHostSignal = signal<boolean>(false);
    private readonly isConnectedSignal = signal<boolean>(false);
    private readonly currentPlayerIdSignal = signal<string | null>(null);
    private readonly hostIdSignal = signal<string | null>(null);
    private readonly roomEndedSignal = signal<RoomEndReason | null>(null);

    constructor() {
        this.setupGatewaySubscriptions();
        this.checkConnectionStatus();
    }

    get accessCode(): Signal<string | null> {
        return this.accessCodeSignal.asReadonly();
    }

    get players(): Signal<WaitingRoomPlayer[]> {
        return this.playersSignal.asReadonly();
    }

    get isHost(): Signal<boolean> {
        return this.isHostSignal.asReadonly();
    }

    get currentPlayerId(): Signal<string | null> {
        return this.currentPlayerIdSignal.asReadonly();
    }

    get isConnected(): Signal<boolean> {
        return this.isConnectedSignal.asReadonly();
    }

    get hostId(): Signal<string | null> {
        return this.hostIdSignal.asReadonly();
    }

    get roomEnded(): Signal<RoomEndReason | null> {
        return this.roomEndedSignal.asReadonly();
    }

    isCurrentPlayer(player: WaitingRoomPlayer): boolean {
        const id = this.currentPlayerIdSignal();
        return !!id && player.id === id;
    }

    checkConnectionStatus(): boolean {
        const isConnected = this.socketClient.isSocketAlive();
        this.isConnectedSignal.set(isConnected);
        return isConnected;
    }

    ensureConnection(): boolean {
        if (!this.socketClient.isSocketAlive()) {
            try {
                this.socketClient.connect();
                const isConnected = this.socketClient.isSocketAlive();
                this.isConnectedSignal.set(isConnected);
                return isConnected;
            } catch (error) {
                this.isConnectedSignal.set(false);
                return false;
            }
        }
        this.isConnectedSignal.set(true);
        return true;
    }

    createRoom(params: RoomCreationParams): Observable<boolean> {
        if (!this.ensureConnection()) {
            return of(false);
        }

        const request = {
            hostName: params.hostName,
            hostAvatar: params.hostAvatar,
            attributeModifier: params.attributeModifier,
            attributes: params.attributes,
            gameId: params.gameId,
        };

        return this.waitingRoomGateway.createRoom(request).pipe(
            map((result) => {
                this.currentPlayerIdSignal.set(result.player.id);
                this.isHostSignal.set(true);
                this.hostIdSignal.set(result.player.id);
                this.accessCodeSignal.set(result.roomId);
                this.currentRoomIdSignal.set(result.roomId);
                this.playersSignal.set([PlayerMapper.toWaitingRoomPlayer(result.player)]);
                return true;
            }),
            catchError(() => of(false)),
        );
    }

    leaveRoom(): Observable<boolean> {
        const roomId = this.currentRoomIdSignal();
        const playerId = this.currentPlayerIdSignal();

        if (!roomId || !playerId) {
            return of(false);
        }

        return this.waitingRoomGateway
            .leaveRoom({
                roomId,
                playerId,
            })
            .pipe(
                map(() => {
                    this.resetRoom();
                    return true;
                }),
                catchError(() => of(false)),
            );
    }

    removePlayer(playerId: string): Observable<boolean> {
        const roomId = this.currentRoomIdSignal();
        const adminId = this.currentPlayerIdSignal();

        if (!roomId || !adminId || !this.isHostSignal()) {
            return of(false);
        }

        return this.waitingRoomGateway.removePlayer(roomId, playerId, adminId).pipe(
            map((result) => {
                if (result.success) {
                    this.playersSignal.set(result.players.map(PlayerMapper.toWaitingRoomPlayer));
                    return true;
                }
                return false;
            }),
            catchError(() => of(false)),
        );
    }

    resetRoom(): void {
        this.accessCodeSignal.set(null);
        this.currentRoomIdSignal.set(null);
        this.playersSignal.set([]);
        this.isHostSignal.set(false);
        this.currentPlayerIdSignal.set(null);
        this.hostIdSignal.set(null);
        this.waitingRoomGateway.resetState();
    }

    private setupGatewaySubscriptions(): void {
        this.waitingRoomGateway.roomId$.subscribe((roomId) => {
            if (roomId) {
                this.accessCodeSignal.set(roomId);
                this.currentRoomIdSignal.set(roomId);
            } else {
                this.accessCodeSignal.set(null);
                this.currentRoomIdSignal.set(null);
            }
        });

        this.waitingRoomGateway.players$.subscribe((players) => {
            this.playersSignal.set(players.map(PlayerMapper.toWaitingRoomPlayer));
        });

        this.waitingRoomGateway.isHost$.subscribe((isHost) => {
            this.isHostSignal.set(isHost);
        });

        this.waitingRoomGateway.hostId$.subscribe((hostId) => {
            this.hostIdSignal.set(hostId || null);
        });

        this.waitingRoomGateway.currentPlayerId$.subscribe((playerId) => {
            this.currentPlayerIdSignal.set(playerId);
        });

        this.waitingRoomGateway.roomEnded$.subscribe((reason) => {
            this.roomEndedSignal.set(reason);
            this.resetRoom();
        });
    }
}
