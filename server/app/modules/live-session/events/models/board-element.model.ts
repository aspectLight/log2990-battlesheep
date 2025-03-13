import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

export interface BoardElement {
    readonly position: GridCoordinate;
    readonly itemType?: ItemType;
    readonly tileType?: TileType;
}
