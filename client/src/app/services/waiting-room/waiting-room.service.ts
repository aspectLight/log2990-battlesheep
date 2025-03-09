import { Injectable, Signal, inject, signal } from '@angular/core';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import { WaitingRoomGateway } from '@app/services/gateway/waiting-room.gateway';
import { PlayerMapper } from '@app/shared/utils/player-mapper';
import { RoomEndReason, StartGameFailureReason, StartGameResult } from '@common/dto/events/waiting-room-events';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Observable, Subject, catchError, lastValueFrom, map, of } from 'rxjs';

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
    // Public signals for reactive state
    readonly isStartingGame = signal<boolean>(false);
    readonly gameStartError = signal<string | null>(null);
    readonly isLoading = signal<boolean>(false);
    readonly gameStartingSignal = new Subject<void>();

    // Private dependencies
    private readonly waitingRoomGateway = inject(WaitingRoomGateway);
    private readonly socketClient = inject(SocketClientService);

    // Private state signals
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

        // Listen for game starting event
        this.waitingRoomGateway.gameStarting$.subscribe(() => {
            this.handleGameStarting();
        });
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

    async startGame(roomId: string): Promise<StartGameResult> {
        this.isStartingGame.set(true);
        this.gameStartError.set(null);
        this.isLoading.set(true);

        try {
            const result = await lastValueFrom(this.startGameRequest(roomId));

            if (!result.success) {
                this.handleStartGameError(result);
                return result;
            }

            // Success is handled by the gameStarting$ event
            return result;
        } catch (error) {
            const errorMessage = 'An unexpected error occurred. Please try again.';
            this.gameStartError.set(errorMessage);
            return {
                success: false,
                reason: StartGameFailureReason.GameCreationFailed,
            };
        } finally {
            this.isLoading.set(false);
            this.isStartingGame.set(false);
        }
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

    private handleGameStarting(): void {
        this.isLoading.set(true);
        this.gameStartingSignal.next();
    }

    private handleStartGameError(result: StartGameResult): void {
        let errorMessage = 'Failed to start game. Please try again.';

        switch (result.reason) {
            case StartGameFailureReason.RoomNotFound:
                errorMessage = 'Room not found.';
                break;
            case StartGameFailureReason.NotAdmin:
                errorMessage = 'Only the admin can start the game.';
                break;
            case StartGameFailureReason.InsufficientPlayers:
                errorMessage = 'At least 2 players are required to start a game.';
                break;
            case StartGameFailureReason.IncompletePlayerCount:
                errorMessage = 'Not enough players for the selected game. Please wait for more players to join.';
                break;
            case StartGameFailureReason.GameCreationFailed:
                errorMessage = 'Failed to create game. Please try again later.';
                break;
        }

        this.gameStartError.set(errorMessage);
    }

    private startGameRequest(roomId: string): Observable<StartGameResult> {
        return this.waitingRoomGateway.startGame(roomId);
    }
}
