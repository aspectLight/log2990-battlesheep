import { inject, Injectable } from '@angular/core';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { DoorState, TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class GameBoardService {
    private readonly boardState = inject(BoardStateService);

    async setDoorState(position: Position, newState: DoorState): Promise<void> {
        const currentState = this.boardState.getStateSnapshot();
        const tile = currentState.tiles[position.row][position.col];

        if (tile.type !== TileType.Door) {
            return;
        }

        const updatedTiles = [...currentState.tiles];
        updatedTiles[position.row] = [...updatedTiles[position.row]];
        updatedTiles[position.row][position.col] = {
            ...tile,
            doorState: newState,
        };

        const newBoardState = { ...currentState, tiles: updatedTiles };
        this.boardState.state.set(newBoardState);
        await this.boardState.markTileDirty(position);
    }
}
