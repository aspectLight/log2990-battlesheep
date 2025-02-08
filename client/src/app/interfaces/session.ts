import { Character } from './character';

export interface Session {
    gameId: string;
    character: Character;
    sessionToken: string;
}
