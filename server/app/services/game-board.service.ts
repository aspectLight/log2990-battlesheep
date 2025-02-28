import { GameGateway } from '@app/gateways/game.gateway';
import { DoorState, TileType } from '@app/shared/enums/tile.enum';
import { Item } from '@app/shared/interfaces/item.interface';
import { Position } from '@app/shared/interfaces/position.interface';
import { Tile } from '@app/shared/interfaces/tile.interface';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GameBoardService {
    private board: Tile[][] = [];
    private items: Item[] = [];

    constructor(private readonly gameGateway: GameGateway) {}

    initializeBoard(tiles: Tile[][], items: Item[]) {
        this.validateBoard(tiles);
        this.board = this.cloneBoard(tiles);
        this.items = [...items];
    }

    getTileAt(position: Position): Tile {
        return { ...this.board[position.row][position.col] };
    }

    toggleDoorState(position: Position): void {
        const tile = this.board[position.row][position.col];
        if (tile.type === TileType.Door) {
            tile.doorState = tile.doorState === DoorState.Open ? DoorState.Closed : DoorState.Open;
            this.gameGateway.emitDoorStateChange(position, tile.doorState);
        }
    }

    private cloneBoard(tiles: Tile[][]): Tile[][] {
        return tiles.map((row) =>
            row.map((tile) => ({
                ...tile,
                position: { ...tile.position },
            })),
        );
    }

    private validateBoard(tiles: Tile[][]) {
        if (!tiles.length) {
            throw new Error('Board cannot be empty');
        }

        const rowLength = tiles[0].length;
        const isValid = tiles.every((row) => {
            return (
                row.length === rowLength &&
                row.every(
                    (tile) =>
                        tile.type !== undefined && tile.position !== undefined && tile.isWalkable !== undefined && tile.movementCost !== undefined,
                )
            );
        });

        if (!isValid) {
            throw new Error('Invalid board configuration');
        }
    }
}
