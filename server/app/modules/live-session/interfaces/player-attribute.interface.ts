import { Attribute } from '@common/enums/attribute.enum';

export interface AttributeUpdateContext {
    readonly channelId: string;
    readonly playerId: string;
    readonly attributeType: Attribute;
    readonly newValue: number;
}

export interface AttributeUpdateMap {
    readonly channelId: string;
    readonly playerId: string;
    readonly updates: Partial<Record<Attribute, number>>;
}
