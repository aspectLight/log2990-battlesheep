import { Injectable } from '@angular/core';
import { GameManagerService } from '@app/services/communication/game-manager.service';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { tap } from 'rxjs';
import { BoardContainerMediator } from './board-container-mediator.service';
import { GameMetadataService } from './game-metadata.service';

@Injectable({
    providedIn: 'root',
})
export class EditionPageInitializerService {
    private currentGameId: string | null = null;

    constructor(
        private readonly gameMetadata: GameMetadataService,
        private readonly gameManager: GameManagerService,
        private readonly boardContainerMediator: BoardContainerMediator,
    ) {}

    setGameId(id: string): void {
        this.currentGameId = id;
    }

    initializeNewGame(gameMode: GameMode, gameSize: GameSize): void {
        this.currentGameId = null;

        this.boardContainerMediator.initialize({
            gameMode,
            gameSize,
        });

        this.gameMetadata.initialize({
            name: '',
            description: '',
        });
    }

    reloadExistingGame(): void {
        if (!this.currentGameId) {
            throw new Error('No game ID set. Call setGameId first.');
        }

        this.gameManager
            .getGame(this.currentGameId)
            .pipe(
                tap((game) => {
                    this.currentGameId = game.id;

                    this.boardContainerMediator.initialize({
                        gameMode: game.mode,
                        gameSize: game.size,
                        tiles: game.tiles,
                        items: game.items,
                    });

                    this.gameMetadata.initialize({
                        name: game.name,
                        description: game.description,
                    });
                }),
            )
            .subscribe();
    }

    // !Remove this
    /**
     * Loads a test game with hardcoded data for development purposes
     * Contains a mix of tiles and items to test game functionality
     */
    loadTestGame(): void {
        const WALL_PATTERN_INTERVAL = 3; // !Remove this

        const testTiles = Array.from({ length: 10 }, (_, row) =>
            Array.from({ length: 10 }, (__, col) => ({
                type: (row + col) % WALL_PATTERN_INTERVAL === 0 ? TileType.Wall : TileType.Grass,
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

        this.boardContainerMediator.initialize({
            gameMode: GameMode.Classic,
            gameSize: GameSize.Small,
            tiles: testTiles,
            items: testItems,
        });

        this.gameMetadata.initialize({
            name: 'Test Game',
            description: 'A test game with hardcoded data',
        });
    }
}
