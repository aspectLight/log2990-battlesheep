import { CharacterCreation } from './character.interface';

export interface GameSessionBuilder {
    gameId?: string;
    characterCreation: CharacterCreation;
    accessCode: string;
}
