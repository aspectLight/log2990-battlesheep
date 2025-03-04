import { inject, Injectable } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class GameInitializerService {
    private readonly boardService = inject(BoardStateService);

    loadTestGame(): void {
        const WALL_PATTERN_INTERVAL = 3;

        const testTiles = Array.from({ length: 10 }, (_, row) =>
            Array.from({ length: 10 }, (__, col) => ({
                type: (row + col) % WALL_PATTERN_INTERVAL === 0 ? TileType.Wall : TileType.Door,
                position: { row, col },
            })),
        );

        const testItems = [
            { type: ItemType.SpawnPoint, position: { row: 0, col: 0 } },
            { type: ItemType.SpawnPoint, position: { row: 9, col: 9 } },
            { type: ItemType.Bone, position: { row: 4, col: 4 } },
            { type: ItemType.Bone, position: { row: 5, col: 5 } },
            { type: ItemType.Trap, position: { row: 2, col: 2 } },
            { type: ItemType.Potion, position: { row: 7, col: 7 } },
        ];

        this.boardService.initialize({
            gameMode: GameMode.Classic,
            gameSize: GameSize.Small,
            tiles: testTiles,
            items: testItems,
        });
    }
}
