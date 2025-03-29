import { TileValueMap } from '@app/interfaces/canvas.interface';
import { Position } from '@app/interfaces/game.interface';
import { TileType } from '@common/enums/tile.enum';

/**
 * Interface for tracking active info displays
 */
export interface InfoDisplay {
    position: Position;
    timeoutId: number;
}

/**
 * Direction enum for path rendering
 */
export enum Direction {
    Horizontal = 'horizontal',
    Vertical = 'vertical',
}

/**
 * Path renderer configuration interface and settings
 */
export interface PathRendererConfig {
    fillColor: string;
    strokeColor: string;
    dotRadius: number;
    turnDotRadius: number;
    dotSpacing: number;
    half: number;
    fullCircle: number;
    minTurnPathLength: number;
    innerDotRatio: number;
    lineWidth: number;
}

/**
 * Parameters for line rendering calculations
 */
export interface LineParameters {
    dx: number;
    dy: number;
    distance: number;
    dotCount: number;
}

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

/**
 * Info display configuration constants
 */
export const TOOLTIP_DISPLAY_DURATION = 5000;
export const GRID_CELL_CENTER = 0.5;
export const TOOLTIP_PADDING = 10;
export const TOOLTIP_LINE_SPACING = 18;
export const TOOLTIP_BGB_COLOR = 'rgba(255, 255, 255, 0.8)';
export const TOOLTIP_TEXT_COLOR = 'black';
export const TOOLTIP_OUTLINE_COLOR = 'white';
export const INFO_STROKE_WIDTH = 3;
export const TEXT_HORIZONTAL_ALIGN = 'center';
export const TEXT_VERTICAL_ALIGN = 'middle';

/**
 * Text labels used in info displays
 */
export const INFO_TEXT_LABELS = {
    tile: 'Tuile',
    value: 'Valeur',
    player: 'Joueur',
    unknown: 'Inconnu',
    stateOpen: 'État: Ouvert',
    stateClose: 'État: Fermé',
} as const;

/**
 * Sizing factors for info display rendering
 */
export const INFO_BACKGROUND_WIDTH_FACTOR = 1.1;
export const INFO_TEXT_WIDTH_FACTOR = 1.0;
export const TEXT_PADDING_FACTOR = 0.6;
export const INFO_FONT_SIZE = '11px Arial';
export const SELECTION_CHECK_INTERVAL_MS = 50;

/**
 * Default tile values for different tile types
 */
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

/**
 * Edge highlight renderer configuration
 */
export const EDGE_HIGHLIGHT_COLOR = '#f44336';
export const EDGE_HIGHLIGHT_WIDTH = 3;
export const EDGE_HIGHLIGHT_BASE_BLUR = 5;
export const EDGE_HIGHLIGHT_PULSE_AMPLITUDE = 3;
export const EDGE_HIGHLIGHT_PULSE_FREQUENCY = 300;
