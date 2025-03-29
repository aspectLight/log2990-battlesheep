import { Attribute } from '@common/enums/attribute.enum';
import { GridCoordinate } from './coordinates.model';

export interface SessionParticipant {
    id: string;
    name: string;
    position: GridCoordinate;
    attributes: Record<Attribute, number>;
    hasAbandoned: boolean;
}
