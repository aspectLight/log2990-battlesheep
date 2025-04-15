import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { Player } from '@app/interfaces/player/player-state.interface';

import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { PlayerMapper } from '@app/services/player-mapper/player.mapper';
import { PlayerSocketService } from '@app/services/player-socket/player-socket.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { PlayerPostUpdateFunction, PlayerUpdateFunction } from '@app/types/journal.type';
import { CombatWinsUpdatedDto } from '@common/dtos/combat-event.dto';
import { SessionParticipantDto } from '@common/dtos/game-event.dto';
import {
    PlayerAbandonmentEventDto,
    PlayerActionsPerRoundUpdatedEventDto,
    PlayerAttributeUpdatedEventDto,
    PlayerPositionEventDto,
} from '@common/dtos/player-event.dto';
import { Observable, Subject, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GamePlayerService implements OnDestroy {
    readonly players = signal<Player[]>([]);

    private readonly dirtyPositions = signal<Set<Position>>(new Set());
    private readonly destroy$ = new Subject<void>();
    private channelId: string | undefined;
    private playerId: string | null = null;

    private readonly playerSocket = inject(PlayerSocketService);
    private readonly gameInitSocket = inject(GameInitializationSocketService);
    private readonly combatSocket = inject(CombatSocketService);
    private readonly playerMapper = inject(PlayerMapper);
    private readonly socketClient = inject(SocketClientService);

    constructor() {
        this.setupPositionUpdates();
        this.setupAbandonmentUpdates();
        this.setupAttributeUpdates();
        this.setupActionsPerRoundUpdates();
        this.setupPlayerIdSubscription();
        this.setupChannelIdSubscription();
        this.setupCombatWinsUpdates();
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

    private setupCombatWinsUpdates(): void {
        this.combatSocket
            .onCombatWinsUpdated()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event: CombatWinsUpdatedDto) => {
                this.handleCombatWinsUpdate(event);
            });
    }

    private handlePositionUpdate(event: PlayerPositionEventDto): void {
        const newPosition = this.playerMapper.mapPositionEventToPosition(event);

        this.updatePlayerProperty(
            event.playerId,
            (player) => ({ ...player, position: newPosition }),
            (player) => {
                const oldPosition = player.position;
                this.markPositionsAsDirty([oldPosition, newPosition]);
                return true;
            },
        );
    }

    private handlePlayerAbandonment(event: PlayerAbandonmentEventDto): void {
        this.updatePlayerProperty(
            event.playerId,
            (player) => ({ ...player, hasAbandoned: true }),
            (player) => {
                this.markPositionsAsDirty([player.position]);
                return true;
            },
        );
    }

    private handleAttributeUpdate(event: PlayerAttributeUpdatedEventDto): void {
        this.updatePlayerProperty(event.playerId, (player) => ({
            ...player,
            attributes: {
                ...player.attributes,
                [event.attributeType]: event.newValue,
            },
        }));
    }

    private handleActionsPerRoundChange(event: PlayerActionsPerRoundUpdatedEventDto): void {
        this.updatePlayerProperty(event.playerId, (player) => ({ ...player, actionsPerRound: event.newValue }));
    }

    private handleCombatWinsUpdate(event: CombatWinsUpdatedDto): void {
        this.updatePlayerProperty(event.playerId, (player) => ({ ...player, combatsWon: event.newValue }));
    }

    private updatePlayerProperty(playerId: string, updateFn: PlayerUpdateFunction, postUpdateFn?: PlayerPostUpdateFunction): boolean {
        const currentPlayers = this.players();
        const playerIndex = currentPlayers.findIndex((p) => p.id === playerId);

        if (playerIndex === -1) return false;

        const player = currentPlayers[playerIndex];
        const updatedPlayer = updateFn(player);

        const updatedPlayers = [...currentPlayers];
        updatedPlayers[playerIndex] = updatedPlayer;
        this.players.set(updatedPlayers);

        if (postUpdateFn) return postUpdateFn(player);

        return true;
    }

    private markPositionsAsDirty(positions: Position[]): void {
        this.dirtyPositions.update((dirtyPositions) => {
            const newDirtyPositions = new Set(dirtyPositions);
            positions.forEach((position) => newDirtyPositions.add(position));
            return newDirtyPositions;
        });
    }
}
