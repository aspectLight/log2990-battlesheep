import { Position } from './game.interface';
import { BaseTooltip } from './tooltip.interface';

export interface BaseInfo {
    name: string;
    description: string;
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
