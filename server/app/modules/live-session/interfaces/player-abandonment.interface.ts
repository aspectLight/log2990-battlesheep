import { Attribute } from '@common/enums/attribute.enum';

export interface AbandonmentAttributes {
    readonly channelId: string;
    readonly playerId: string;
    readonly attributes: Record<Attribute, number>;
    readonly hasAbandoned: boolean;
}
