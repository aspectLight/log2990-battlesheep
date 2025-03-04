import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';

export interface DisplayGame {
    readonly id: string;
    readonly name: string;
    readonly mode: GameMode;
    readonly size: GameSize;
    readonly description: string;
    readonly mapImageUrl: string;
    readonly lastModified: Date;
    readonly visibility: boolean;
}
