import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { GameSize } from '@common/enums/game-size.enum';

export interface GameTemplate {
    readonly size: GameSize;
    readonly tiles: TerrainTile[][];
    readonly items: WorldObject[];
}
