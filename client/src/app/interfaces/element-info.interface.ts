import { Position } from './game.interface';

export interface ElementInfo {
    name: string;
    description: string;
    effects?: string;
    additionalInfo?: string;
}

export interface InfoTooltipData {
    visible: boolean;
    title: string;
    description: string;
    position: Position | null;
}
