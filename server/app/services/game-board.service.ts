// import { BoardGateway } from '@app/gateways/board.gateway';
// import { BoardConfig } from '@app/shared/interfaces/game-board.interface';
// import { Item } from '@app/shared/interfaces/item.interface';
// import { Position } from '@app/shared/interfaces/position.interface';
// import { Tile } from '@app/shared/interfaces/tile.interface';
// import { DoorState, TileType } from '@common/enums/tile.enum';
// import { Injectable } from '@nestjs/common';
// @Injectable()
// export class GameBoardService {
//     private board: Tile[][] = [];
//     private items: Item[] = [];

//     constructor(private readonly boardGateway: BoardGateway) {}

//     initialize(boardConfig: BoardConfig) {
//         this.board = this.cloneBoard(boardConfig.tiles);
//         this.items = [...boardConfig.items];
//     }

//     getTileAt(position: Position): Tile {
//         return { ...this.board[position.row][position.col] };
//     }

//     toggleDoorState(position: Position): void {
//         const tile = this.board[position.row][position.col];
//         if (tile.type === TileType.Door) {
//             tile.doorState = tile.doorState === DoorState.Open ? DoorState.Closed : DoorState.Open;
//             this.boardGateway.emitDoorStateChange({ position, newState: tile.doorState });
//         }
//     }

//     private cloneBoard(tiles: Tile[][]): Tile[][] {
//         return tiles.map((row) =>
//             row.map((tile) => ({
//                 ...tile,
//                 position: { ...tile.position },
//             })),
//         );
//     }
// }
