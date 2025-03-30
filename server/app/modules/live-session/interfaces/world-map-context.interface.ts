import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';

export interface WorldMapContext {
    terrain: TerrainTile[][];
    objects: WorldObject[];
}
