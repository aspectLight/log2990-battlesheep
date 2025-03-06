import { ItemType } from '@common/enums/item.enum';
import { Position } from './position.interface';

export interface Item {
    position: Position;
    type: ItemType;
}
