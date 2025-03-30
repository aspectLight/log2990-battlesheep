import { Injectable, OnDestroy, signal } from '@angular/core';
import { Position } from '@app/interfaces/game.interface';
import { Player } from '@app/interfaces/player.interface';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket.service';
import { PlayerSocketService } from '@app/services/player-socket.service';
import { PlayerMapper } from '@app/services/player.mapper';
import { SocketClientService } from '@app/services/socket-client.service';
import { CombatCompletedEventDto } from '@common/dtos/combat-event.dto';
import { SessionParticipantDto } from '@common/dtos/game-event.dto';
import {
    PlayerAbandonmentEventDto,
    PlayerActionsPerRoundUpdatedEventDto,
    PlayerAttributeUpdatedEventDto,
    PlayerPositionEventDto,
} from '@common/dtos/player-event.dto';
import { Observable, Subject, takeUntil } from 'rxjs';
import { CombatSocketService } from './combat-socket.service/combat-socket.service';

@Injectable({
    providedIn: 'root',
})
export class GamePlayerService implements OnDestroy {
    readonly players = signal<Player[]>([]);

    private readonly dirtyPositions = signal<Set<Position>>(new Set());
    private readonly destroy$ = new Subject<void>();
    private channelId: string | undefined;
    private playerId: string | null = null;

    constructor(
        private readonly playerSocket: PlayerSocketService,
        private readonly playerMapper: PlayerMapper,
        private readonly socketClient: SocketClientService,
        private readonly gameInitSocket: GameInitializationSocketService,
        private readonly combatSocket: CombatSocketService,
    ) {
        this.setupPositionUpdates();
        this.setupAbandonmentUpdates();
        this.setupAttributeUpdates();
        this.setupActionsPerRoundUpdates();
        this.setupPlayerIdSubscription();
        this.setupChannelIdSubscription();
        this.setupCombatCompletionUpdates();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    getPlayers(): Player[] {
        return this.players();
    }

    getDirtyPositions(): Set<Position> {
        return this.dirtyPositions();
    }

    clearDirtyPositions(): void {
        this.dirtyPositions.set(new Set());
    }

    markAllPlayerPositionsDirty(): void {
        const positions = new Set<Position>();
        this.players().forEach((player) => positions.add(player.position));
        this.dirtyPositions.set(positions);
    }

    initializePlayers(participants: SessionParticipantDto[]): void {
        const mappedPlayers = participants.map((participant) => this.playerMapper.mapParticipantToPlayer(participant));
        this.players.set(mappedPlayers);

        const initialPositions = new Set<Position>();
        mappedPlayers.forEach((player) => initialPositions.add(player.position));
        this.dirtyPositions.set(initialPositions);
    }

    abandonGame(): Observable<unknown> {
        if (!this.channelId || !this.playerId) {
            throw new Error('Cannot abandon game: Channel ID or Player ID not initialized');
        }

        return this.playerSocket.abandonGame(this.channelId, this.playerId);
    }

    endTurn(): Observable<unknown> {
        if (!this.channelId || !this.playerId) {
            throw new Error('Cannot end turn: Channel ID or Player ID not initialized');
        }

        return this.playerSocket.endTurn(this.channelId, this.playerId);
    }

    private setupPositionUpdates(): void {
        this.playerSocket
            .onPlayerPositionUpdated()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event: PlayerPositionEventDto) => {
                this.handlePositionUpdate(event);
            });
    }

    private setupAbandonmentUpdates(): void {
        this.playerSocket
            .onPlayerAbandonmentUpdated()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event: PlayerAbandonmentEventDto) => {
                this.handlePlayerAbandonment(event);
            });
    }

    private setupAttributeUpdates(): void {
        this.playerSocket
            .onPlayerAttributeUpdated()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event: PlayerAttributeUpdatedEventDto) => {
                this.handleAttributeUpdate(event);
            });
    }

    private setupActionsPerRoundUpdates(): void {
        this.playerSocket
            .onActionsPerRoundChanged()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event: PlayerActionsPerRoundUpdatedEventDto) => {
                this.handleActionsPerRoundChange(event);
            });
    }

    private setupPlayerIdSubscription(): void {
        this.socketClient
            .getSocketId$()
            .pipe(takeUntil(this.destroy$))
            .subscribe((id) => {
                this.playerId = id;
            });
    }

    private setupChannelIdSubscription(): void {
        this.gameInitSocket
            .onGameInitialized()
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => {
                if (data.success) {
                    this.channelId = data.sessionId;
                }
            });
    }

    private setupCombatCompletionUpdates(): void {
        this.combatSocket
            .onCombatCompleted()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event: CombatCompletedEventDto) => {
                this.handleCombatCompletion(event);
            });
    }

    private handlePositionUpdate(event: PlayerPositionEventDto): void {
        const currentPlayers = this.players();
        const player = currentPlayers.find((p) => p.id === event.playerId);

        if (!player) return;

        const oldPosition = player.position;
        const newPosition = this.playerMapper.mapPositionEventToPosition(event);

        const updatedPlayers = currentPlayers.map((p) => (p.id === event.playerId ? { ...p, position: newPosition } : p));
        this.players.set(updatedPlayers);

        const currentDirtyPositions = new Set(this.dirtyPositions());
        currentDirtyPositions.add(oldPosition);
        currentDirtyPositions.add(newPosition);
        this.dirtyPositions.set(currentDirtyPositions);
    }

    private handlePlayerAbandonment(event: PlayerAbandonmentEventDto): void {
        const currentPlayers = this.players();
        const playerIndex = currentPlayers.findIndex((p) => p.id === event.playerId);

        if (playerIndex === -1) return;

        const playerPosition = currentPlayers[playerIndex].position;

        const updatedPlayers = [...currentPlayers];
        updatedPlayers[playerIndex] = {
            ...updatedPlayers[playerIndex],
            hasAbandoned: true,
        };

        this.players.set(updatedPlayers);

        const currentDirtyPositions = new Set(this.dirtyPositions());
        currentDirtyPositions.add(playerPosition);
        this.dirtyPositions.set(currentDirtyPositions);
    }

    private handleAttributeUpdate(event: PlayerAttributeUpdatedEventDto): void {
        const currentPlayers = this.players();
        const playerIndex = currentPlayers.findIndex((p) => p.id === event.playerId);

        if (playerIndex === -1) return;

        const updatedPlayers = [...currentPlayers];
        const player = updatedPlayers[playerIndex];

        updatedPlayers[playerIndex] = {
            ...player,
            attributes: {
                ...player.attributes,
                [event.attributeType]: event.newValue,
            },
        };

        this.players.set(updatedPlayers);
    }

    private handleActionsPerRoundChange(event: PlayerActionsPerRoundUpdatedEventDto): void {
        const currentPlayers = this.players();
        const playerIndex = currentPlayers.findIndex((p) => p.id === event.playerId);

        if (playerIndex === -1) return;

        const updatedPlayers = [...currentPlayers];
        const player = updatedPlayers[playerIndex];

        updatedPlayers[playerIndex] = {
            ...player,
            actionsPerRound: event.newValue,
        };

        this.players.set(updatedPlayers);
    }

    private handleCombatCompletion(event: CombatCompletedEventDto): void {
        const currentPlayers = this.players();
        const winnerIndex = currentPlayers.findIndex((p) => p.id === event.winnerId);

        if (winnerIndex === -1) return;

        const updatedPlayers = [...currentPlayers];
        const winner = updatedPlayers[winnerIndex];

        updatedPlayers[winnerIndex] = {
            ...winner,
            combatsWon: winner.combatsWon + 1,
            actionsPerRound: Math.max(0, winner.actionsPerRound - 1),
        };

        this.players.set(updatedPlayers);
    }
}
