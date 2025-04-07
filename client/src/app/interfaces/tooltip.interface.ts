import { TooltipPositionKey } from '@app/enums/tooltip.enum';

export interface BaseTooltip {
    visible: boolean;
}

export interface TooltipPosition {
    [TooltipPositionKey.Top]: string;
    [TooltipPositionKey.Bottom]: string;
    [TooltipPositionKey.Left]: string;
    [TooltipPositionKey.Right]: string;
}
