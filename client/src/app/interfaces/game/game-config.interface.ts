import { BaseInfo } from '@app/interfaces/core/base.interface';
import { FieldValidation } from '@app/interfaces/core/validation.interface';
import { BaseBoardConfig } from '@app/interfaces/game/board.interface';
import { CanvasItem } from './item.interface';
import { CanvasTile } from './terrain.interface';

export interface GameEditionConfig extends BaseBoardConfig {
    tiles?: CanvasTile[][];
    items?: CanvasItem[];
}

export interface GameMetadata extends BaseInfo {}

export interface GameMetadataValidation {
    name: FieldValidation;
    description: FieldValidation;
}
