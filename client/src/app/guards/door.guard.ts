import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { DoorState, TileType } from '@common/enums/tile.enum';

export function isDoor(tile: CanvasTile): boolean {
    return tile && tile.type === TileType.Door;
}

export function isDoorWithState(tile: CanvasTile, state: DoorState): boolean {
    return isDoor(tile) && tile.doorState === state;
}

export function isOpenDoor(tile: CanvasTile): boolean {
    return isDoorWithState(tile, DoorState.Open);
}
