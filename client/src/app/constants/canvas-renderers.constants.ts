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

export const TILE_EFFECT_DESCRIPTIONS = {
    [TileType.Water]: 'cout de déplacement de 2',
    [TileType.Wall]: 'Infranchissable',
    [TileType.Ice]: 'cout de déplacement de 0',
    [TileType.Door]: 'Peut être ouverte ou fermée',
    [TileType.Grass]: 'cout de déplacement de 1',
};

export const EDGE_HIGHLIGHT_COLOR = '#f44336';
export const EDGE_HIGHLIGHT_WIDTH = 3;
export const EDGE_HIGHLIGHT_BASE_BLUR = 5;
export const EDGE_HIGHLIGHT_PULSE_AMPLITUDE = 3;
export const EDGE_HIGHLIGHT_PULSE_FREQUENCY = 300;
export const ITEM_BUFFER_FLUSH_INTERVAL = 50;
