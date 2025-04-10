import { TooltipPositionKey } from '@app/enums/tooltip.enum';
import { TooltipPosition } from '@app/interfaces/ui/tooltip.interface';

export const TOOLTIP_DISPLAY_DURATION = 3000;
export const TOOLTIP_DELAY = 500;
export const TOOLTIP_MARGIN = 20;

export const DEFAULT_TOOLTIP_POSITION: TooltipPosition = {
    [TooltipPositionKey.Top]: '20px',
    [TooltipPositionKey.Bottom]: 'auto',
    [TooltipPositionKey.Left]: 'auto',
    [TooltipPositionKey.Right]: '20px',
};

export const FIXED_TOP_RIGHT_POSITION: TooltipPosition = {
    [TooltipPositionKey.Top]: `${TOOLTIP_MARGIN}px`,
    [TooltipPositionKey.Right]: `${TOOLTIP_MARGIN}px`,
    [TooltipPositionKey.Bottom]: 'auto',
    [TooltipPositionKey.Left]: 'auto',
};
