export type Attribute = 'health' | 'speed' | 'attack' | 'defense';

export interface Character {
    id: string;
    name: string;
    attributes: Record<Attribute, number>;
    imageId: string;
    choice: 'attack' | 'defense';
}

export interface AttributeDetails {
    attribute: Attribute;
    description: string;
    iconUrl: string;
    isChoice?: boolean;
}
