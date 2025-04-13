import { Injectable, inject } from '@angular/core';
import { GameEditionPageMode } from '@app/enums/game.enum';
import { GridCoordinate, Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { BoardContainerMediator } from '@app/services/board-container-mediator/board-container-mediator.service';
import { GameManagerService } from '@app/services/game-manager/game-manager.service';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { ItemDto } from '@common/dtos/game.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { v4 as uuidv4 } from 'uuid';

@Injectable({
    providedIn: 'root',
})
export class EditionPageInitializerService {
    private currentGameId: string | null;
    private editionMode: GameEditionPageMode;
    private readonly boardContainerMediator = inject(BoardContainerMediator);
    private readonly gameMetadata = inject(GameMetadataService);
    private readonly gameManager = inject(GameManagerService);

    constructor() {
        this.currentGameId = null;
        this.editionMode = GameEditionPageMode.Creating;
    }

    setGameId(id: string): void {
        this.currentGameId = id;
    }

    getCurrentGameId(): string | null {
        return this.currentGameId;
    }

    setEditionMode(mode: GameEditionPageMode): void {
        this.editionMode = mode;
    }

    isEditingMode(): boolean {
        return this.editionMode === GameEditionPageMode.Editing;
    }

    async initializeNewGame(gameMode: GameMode, gameSize: GameSize): Promise<void> {
        this.currentGameId = null;
        this.editionMode = GameEditionPageMode.Creating;

        await this.boardContainerMediator.initialize({
            gameMode,
            gameSize,
        });

        this.gameMetadata.reset();
        this.gameMetadata.initialize({
            name: '',
            description: '',
        });
    }

    reloadExistingGame(): void {
        if (!this.currentGameId) {
            throw new Error('No game ID set. Call setGameId first.');
        }
        this.editionMode = GameEditionPageMode.Editing;

        this.gameManager.getGame(this.currentGameId).subscribe({
            next: (game) => {
                this.currentGameId = game.id;

                this.boardContainerMediator
                    .initialize({
                        gameMode: game.mode,
                        gameSize: game.size,
                        tiles: game.tiles,
                        items: this.mapItemsWithId(game.items),
                    })
                    .then(() => {
                        this.gameMetadata.initialize({
                            name: game.name,
                            description: game.description,
                        });
                    });
            },
        });
    }

    private mapItemsWithId(items: ItemDto[]): CanvasItem[] {
        return items.map((item) => ({
            id: uuidv4(),
            type: item.type,
            position: this.mapPosition(item.position),
        }));
    }

    private mapPosition(position: GridCoordinate): Position {
        return {
            row: position.row,
            col: position.col,
        };
    }
}
