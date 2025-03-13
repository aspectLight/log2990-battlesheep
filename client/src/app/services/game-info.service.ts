// import { Injectable, Signal, WritableSignal, computed, signal } from '@angular/core';
// import { toSignal } from '@angular/core/rxjs-interop';
// import { GameInfo, GameInfoDisplay, OpponentInfoDisplay, PlayerInfoDisplay } from '@app/interfaces/sprint2';
// import { GameStateGateway } from '@app/services/gateway/game-state.gateway';
// import { PlayerGateway } from '@app/services/gateway/player.gateway';
// import { GameMapper } from '@app/shared/utils/game-mapper';
// import { PlayerMapper } from '@app/shared/utils/player-mapper';
// import { PlayerDto } from '@common/dto/events';

// @Injectable({
//     providedIn: 'root',
// })
// export class GameInfoService {
//     readonly timer: Signal<number>;
//     readonly activePlayerCount: Signal<number>;
//     readonly adminId: Signal<string | undefined>;
//     readonly playerInfoDisplay: Signal<PlayerInfoDisplay | undefined>;
//     readonly opponentsInfoDisplay: Signal<OpponentInfoDisplay[]>;
//     readonly currentPlayerId: Signal<string | undefined>;
//     readonly gameInfoDisplay: Signal<GameInfoDisplay | undefined>;

//     private readonly gameInfo: Signal<GameInfo | undefined>;
//     private readonly players: Signal<PlayerDto[]>;

//     private readonly userPlayerIdSignal: WritableSignal<string>;
//     private readonly userPlayer: Signal<PlayerDto | undefined>;
//     private readonly activePlayer: Signal<PlayerDto | undefined>;

//     constructor(
//         private readonly gameStateGateway: GameStateGateway,
//         private readonly playerGateway: PlayerGateway,
//     ) {
//         this.timer = toSignal(this.gameStateGateway.timer$, { initialValue: 0 });
//         this.activePlayerCount = toSignal(this.gameStateGateway.activePlayerCount$, { initialValue: 0 });
//         this.adminId = toSignal(this.gameStateGateway.adminId$);
//         this.gameInfo = toSignal(this.gameStateGateway.gameInfo$);
//         this.players = toSignal(this.playerGateway.players$, { initialValue: [] });
//         this.currentPlayerId = toSignal(this.gameStateGateway.currentPlayerId$);

//         this.userPlayerIdSignal = signal('');

//         this.userPlayer = computed(() => {
//             const id = this.userPlayerIdSignal();
//             return id ? this.players().find((player) => player.id === id) : undefined;
//         });

//         this.activePlayer = computed(() => {
//             const id = this.currentPlayerId();
//             return id ? this.players().find((player) => player.id === id) : undefined;
//         });

//         this.playerInfoDisplay = this.createPlayerInfoDisplay();
//         this.opponentsInfoDisplay = this.createOpponentsInfoDisplay();
//         this.gameInfoDisplay = this.createGameInfoDisplay();
//     }

//     private createPlayerInfoDisplay(): Signal<PlayerInfoDisplay | undefined> {
//         return computed(() => {
//             const player = this.userPlayer();
//             return player ? PlayerMapper.toPlayerInfoDisplay(player) : undefined;
//         });
//     }

//     private createOpponentsInfoDisplay(): Signal<OpponentInfoDisplay[]> {
//         return computed(() => {
//             const userId = this.userPlayerIdSignal();
//             return userId
//                 ? this.players()
//                       .filter((player) => player.id !== userId)
//                       .map(PlayerMapper.toOpponentInfoDisplay)
//                 : [];
//         });
//     }

//     private createGameInfoDisplay(): Signal<GameInfoDisplay | undefined> {
//         return computed(() => {
//             const gameInfo = this.gameInfo();
//             const currentPlayer = this.activePlayer();
//             if (!gameInfo || !currentPlayer) {
//                 return undefined;
//             }
//             return GameMapper.toGameInfoDisplay(gameInfo, currentPlayer, this.players().length);
//         });
//     }
// }
