import { Character } from './character.interface';

export interface CreateSessionDto {
    gameId: string;
    character: Character;
    sessionToken: string;
}
