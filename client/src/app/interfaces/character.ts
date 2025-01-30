export interface Character {
    id: string;
    name: string;
    attributes: {
        health: number;
        speed: number;
        attack: number;
        defense: number;
    };
    imageId: string;
    choice: 'attack' | 'defense';
}
