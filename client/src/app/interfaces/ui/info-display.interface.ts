import { BaseInfo } from '@app/interfaces/core/base.interface';
import { BaseXYCoordinate, Position } from '@app/interfaces/core/coordinate.interface';
import { BaseTooltip } from '@app/interfaces/ui/tooltip.interface';

export interface InfoDisplay {
    position: Position;
    timeoutId: number;
}

export interface TooltipInfo extends BaseTooltip, BaseXYCoordinate {
    text: string;
}

export interface ElementInfo extends BaseInfo {
    effects?: string;
    additionalInfo?: string;
}

export interface InfoTooltipData extends BaseTooltip {
    title: string;
    description: string;
    position: Position | null;
}
