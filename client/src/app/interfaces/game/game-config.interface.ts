import { BaseInfo } from '@app/interfaces/core/base.interface';
import { FieldValidation } from '@app/interfaces/core/validation.interface';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { CanvasItem } from './item.interface';
import { CanvasTile } from './terrain.interface';

export interface GameEditionConfig {
    gameMode: GameMode;
    gameSize: GameSize;
    tiles?: CanvasTile[][];
    items?: CanvasItem[];
}

export interface GameMetadata extends BaseInfo {}

export interface GameMetadataValidation {
    name: FieldValidation;
    description: FieldValidation;
}
