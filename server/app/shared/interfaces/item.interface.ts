import { ItemType } from '@app/shared/enums/item.enum';
import { Position } from './position.interface';

export interface Item {
    position: Position;
    type: ItemType;
}
