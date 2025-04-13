import { BaseInfo } from '@app/interfaces/core/base.interface';
import { BaseXYCoordinate, Position } from '@app/interfaces/core/coordinate.interface';
import { BaseTooltip } from '@app/interfaces/ui/tooltip.interface';

export interface InfoDisplay {
    position: Position;
    timeoutId: number;
}

export interface BaseTooltipInfo extends BaseTooltip {
    title?: string;
    text?: string;
    description?: string;
}

export interface TooltipInfo extends BaseTooltipInfo, BaseXYCoordinate {
    text: string;
}

export interface ElementInfo extends BaseInfo {
    effects?: string;
    additionalInfo?: string;
}

export interface InfoTooltipData extends BaseTooltipInfo {
    title: string;
    description: string;
    position: Position | null;
}
