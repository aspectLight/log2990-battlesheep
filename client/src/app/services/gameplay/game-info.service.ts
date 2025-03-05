import { Injectable, Signal, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { GameInfoDto } from '@app/shared/interfaces/game/game-info-dto.interface';
import { GameInfoDisplay, OpponentInfoDisplay, PlayerInfoDisplay, PlayerInfoDto } from '@app/shared/interfaces/player/player-info-dto.interface';
import { GameStateGateway } from './gateway/game-state.gateway';

@Injectable({
    providedIn: 'root',
})
export class GameInfoService {
    readonly gameInfo: Signal<GameInfoDto | undefined> = toSignal(this.gameStateGateway.gameInfo$);
    readonly players: Signal<PlayerInfoDto[]> = toSignal(this.gameStateGateway.players$, { initialValue: [] });
    readonly currentPlayerId: Signal<string | undefined> = toSignal(this.gameStateGateway.currentPlayerId$);
    readonly timer: Signal<number> = toSignal(this.gameStateGateway.timer$, { initialValue: 0 });
    readonly activePlayerCount: Signal<number> = toSignal(this.gameStateGateway.activePlayerCount$, { initialValue: 0 });
    readonly adminId: Signal<string | undefined> = toSignal(this.gameStateGateway.adminId$, { initialValue: '' });

    readonly currentPlayer: Signal<PlayerInfoDto | undefined> = computed(() => {
        const id = this.currentPlayerId();
        return id ? this.players().find((player) => player.id === id) : undefined;
    });

    readonly userPlayer: Signal<PlayerInfoDto | undefined> = computed(() => {
        return this.players().find((player) => player.id === this.playerId);
    });

    readonly playerId: string;

    readonly playerInfoDisplay: Signal<PlayerInfoDisplay | undefined> = this.createPlayerInfoDisplay();
    readonly opponentsInfoDisplay: Signal<OpponentInfoDisplay[]> = this.createOpponentsInfoDisplay();
    readonly gameInfoDisplay: Signal<GameInfoDisplay | undefined> = this.createGameInfoDisplay();

    constructor(private readonly gameStateGateway: GameStateGateway) {}

    private createPlayerInfoDisplay(): Signal<PlayerInfoDisplay | undefined> {
        return computed(() => {
            const player = this.userPlayer();
            if (!player) {
                return undefined;
            }

            return {
                name: player.name,
                avatar: player.avatar,
                attributes: player.attributes,
                maxAttributes: player.maxAttributes,
                diceType: player.diceType,
                movementPoints: player.movementPoints,
                actionPoints: player.actionPoints,
            };
        });
    }

    private createOpponentsInfoDisplay(): Signal<OpponentInfoDisplay[]> {
        return computed(() => {
            const targetId = this.playerId;
            if (!targetId) {
                return [];
            }

            return this.players()
                .filter((player) => player.id !== targetId)
                .map((player) => ({
                    id: player.id,
                    name: player.name,
                    combatsWon: player.combatsWon,
                    hasAbandoned: player.hasAbandoned,
                }));
        });
    }

    private createGameInfoDisplay(): Signal<GameInfoDisplay | undefined> {
        return computed(() => {
            const gameInfo = this.gameInfo();
            const currentPlayer = this.currentPlayer();
            const userPlayer = this.userPlayer();
            const players = this.players();

            if (!gameInfo || !currentPlayer || !userPlayer) {
                return undefined;
            }

            return {
                size: gameInfo.size,
                numberOfPlayers: players.length,
                currentPlayerName: currentPlayer.name,
                isUsersTurn: currentPlayer.id === this.playerId,
                userPlayerName: userPlayer.name,
            };
        });
    }
}
