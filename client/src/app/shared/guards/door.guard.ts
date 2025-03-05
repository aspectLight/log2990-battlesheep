import { CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { DoorState, TileType } from '@common/enums/tile.enum';

export function isDoor(tile: CanvasTile): boolean {
    return tile.type === TileType.Door && 'doorState' in tile;
}

export function isDoorWithState(tile: CanvasTile, state: DoorState): boolean {
    return isDoor(tile) && tile.doorState === state;
}

export function isOpenDoor(tile: CanvasTile): boolean {
    return isDoorWithState(tile, DoorState.Open);
}

export function isClosedDoor(tile: CanvasTile): boolean {
    return isDoorWithState(tile, DoorState.Closed);
}
