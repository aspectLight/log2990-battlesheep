import { Position } from '@app/shared/interfaces/common/position.interface';
import { ItemType } from '@common/enums/item.enum';
export interface Item {
    position: Position;
    type: ItemType;
}
