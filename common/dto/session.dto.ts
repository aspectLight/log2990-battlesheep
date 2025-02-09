import { Character } from '../interfaces/character';

export interface CreateSessionDto {
    gameId: string;
    character: Character;
    sessionToken: string;
}
