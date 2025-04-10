import { TileValueMap } from '@app/interfaces/game/terrain.interface';
import { PathRendererConfig } from '@app/interfaces/ui/canvas.interface';
import { TileType } from '@common/enums/tile.enum';

export const PATH_RENDERER_CONFIG: PathRendererConfig = {
    fillColor: 'white',
    strokeColor: 'black',
    dotRadius: 3,
    turnDotRadius: 4,
    dotSpacing: 10,
    half: 0.5,
    fullCircle: Math.PI * 2,
    minTurnPathLength: 3,
    innerDotRatio: 0.7,
    lineWidth: 1,
};

export const DEFAULT_TILE_VALUES: TileValueMap = {
    [TileType.Ice]: 0,
    [TileType.Grass]: 1,
    [TileType.Door]: 1,
    [TileType.Water]: 2,
    [TileType.Wall]: -1,
} as const;

export const TILE_EFFECT_DESCRIPTIONS = {
    [TileType.Water]: 'Affaiblissement',
    [TileType.Wall]: 'Protection',
    [TileType.Ice]: 'Précision',
    [TileType.Door]: 'Défense',
    [TileType.Grass]: 'Régénération',
};

export const EDGE_HIGHLIGHT_COLOR = '#f44336';
export const EDGE_HIGHLIGHT_WIDTH = 3;
export const EDGE_HIGHLIGHT_BASE_BLUR = 5;
export const EDGE_HIGHLIGHT_PULSE_AMPLITUDE = 3;
export const EDGE_HIGHLIGHT_PULSE_FREQUENCY = 300;
