import { Injectable, Signal, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { GameInfoDto } from '@app/shared/interfaces/game/game-info-dto.interface';
import { GameInfoDisplay, OpponentInfoDisplay, PlayerInfoDisplay, PlayerInfoDto } from '@app/shared/interfaces/player/player-info-dto.interface';
import { GameStateGateway } from './game-state.gateway';

@Injectable({
    providedIn: 'root',
})
export class GameInfoService {
    readonly gameInfo: Signal<GameInfoDto | undefined> = toSignal(this.gameStateGateway.gameInfo$);
    readonly players: Signal<PlayerInfoDto[] | undefined> = toSignal(this.gameStateGateway.players$, { initialValue: [] });
    readonly currentPlayerId: Signal<string | undefined> = toSignal(this.gameStateGateway.currentPlayerId$);
    readonly currentPlayer: Signal<PlayerInfoDto | undefined> = toSignal(this.gameStateGateway.currentPlayer$);
    readonly timer: Signal<number> = toSignal(this.gameStateGateway.timer$, { initialValue: 0 });
    readonly activePlayerCount: Signal<number> = toSignal(this.gameStateGateway.activePlayerCount$, { initialValue: 0 });

    readonly playerId: string;

    constructor(private readonly gameStateGateway: GameStateGateway) {}

    getPlayerInfoDisplay(): Signal<PlayerInfoDisplay> {
        return computed(() => {
            const player = this.players().find((p) => p.id === this.playerId);

            if (!player) {
                throw new Error(`Player with ID ${this.playerId} not found`);
            }

            return {
                name: player.name,
                avatar: player.avatar,
                attributes: player.attributes,
                maxAttributes: player.maxAttributes,
                diceType: player.diceType,
                isActive: player.isActive,
                movementPoints: player.movementPoints,
                actionPoints: player.actionPoints,
            };
        });
    }

    getOpponentsInfoDisplay(): Signal<OpponentInfoDisplay[]> {
        return computed(() => {
            const targetId = this.playerId;

            if (!targetId) {
                throw new Error('Target ID not found');
            }

            return this.players()
                .filter((player) => player.id !== targetId)
                .map((player) => ({
                    name: player.name,
                    combatsWon: player.combatsWon,
                    isActive: player.isActive,
                    isOrganizer: player.isOrganizer,
                    hasAbandoned: player.hasAbandoned,
                }));
        });
    }

    getGameInfoDisplay(): Signal<GameInfoDisplay | undefined> {
        return computed(() => {
            const gameInfo = this.gameInfo();
            const currentPlayer = this.currentPlayer();
            const players = this.players();
            const userPlayer = players.find((p) => p.id === this.playerId);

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
