import { GameMode } from '@shared/enums/game-mode.enum';
import { GameSize } from '@shared/enums/game-size.enum';
import { ItemType } from '@shared/enums/item.enum';

export interface ContainerConfig {
    gameMode: GameMode;
    gameSize: GameSize;
    items?: ContainerItem[];
}

export interface ContainerItem {
    stock: number;
    type: ItemType;
}
