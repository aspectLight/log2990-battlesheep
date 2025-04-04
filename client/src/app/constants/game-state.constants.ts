import { GameError } from '@app/enums/game.enum';
import { GameEndReason } from '@common/dtos/game-event.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { NOTIFICATION_TIMING } from './notification.constants';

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

export const STATE_PARAMS = {
    game: {
        mode: 'gameMode',
        size: 'gameSize',
        id: 'id',
    },
} as const;

export const STATE_DEFAULTS = {
    form: {
        gameMode: GameMode.Classic,
        gameSize: GameSize.Medium,
    },
} as const;

export const GAME_MESSAGES = {
    titles: {
        victory: 'Victoire !',
        gameOver: 'Partie terminée',
    },
    winner: {
        [GameEndReason.DefaultWin]: 'Vous avez gagné car vous êtes le dernier joueur restant !',
        [GameEndReason.Completed]: 'Vous avez gagné la partie !',
        [GameEndReason.CombatDomination]: 'Vous avez gagné par domination en combat !',
        default: 'Vous avez gagné la partie !',
    },
    gameEnd: {
        [GameEndReason.DefaultWin]: 'Un joueur a gagné car il est le dernier restant.',
        [GameEndReason.Completed]: 'La partie est terminée.',
        [GameEndReason.CombatDomination]: 'Un joueur a gagné par domination en combat.',
        default: 'La partie est terminée.',
    },
} as const;

export const TIME_FORMAT = {
    secondsInMinute: 60,
    padding: {
        char: '0',
        length: 2,
    },
    defaultDisplay: '00:00',
} as const;

export const NEXT_PLAYER_NOTIFICATION_INTERVAL = {
    minValue: 0,
    maxValue: 3,
} as const;

export const GAME_END_NAVIGATION_DELAY = NOTIFICATION_TIMING.forcedNavigationDelay;
