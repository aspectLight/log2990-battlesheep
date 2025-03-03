import { ItemType } from '@common/enums/item.enum';
import { Position } from '@common/interfaces/position.interface';

export interface Item {
    position: Position;
    type: ItemType;
}
