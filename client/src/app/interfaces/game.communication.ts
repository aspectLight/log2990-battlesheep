import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';

export interface GameDisplay {
    readonly id: string;
    readonly name: string;
    readonly mode: GameMode;
    readonly size: GameSize;
    readonly description: string;
    readonly mapImageUrl: string;
    readonly lastModified: Date;
    visibility: boolean;
}

export interface GameVisibilityAction {
    gameId: string;
    currentVisibility: boolean;
}
