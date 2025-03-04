import { GameError } from '@app/shared/enums/game-state.enum';

export const GAME_CARD_ERROR_MESSAGES = {
    user: {
        [GameError.NotFound]: "Ce jeu n'est plus disponible",
        [GameError.NotVisible]: 'Ce jeu est temporairement indisponible',
        [GameError.Error]: 'Une erreur est survenue',
    } as Record<GameError, string>,
    admin: {
        [GameError.NotFound]: "Ce jeu n'existe plus",
        [GameError.VisibilityConflict]: 'La visibilité du jeu ne peut pas être modifiée',
        [GameError.Error]: 'Une erreur est survenue',
    } as Record<GameError, string>,
} as const;
