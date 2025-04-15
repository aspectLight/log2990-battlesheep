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

export interface TooltipElement {
    title: string;
    description: string;
}

export interface InfoTooltipData extends BaseTooltip {
    elements: TooltipElement[];
    position: Position | null;
}

export interface ElementInfo extends BaseInfo {
    effects?: string;
    additionalInfo?: string;
}
