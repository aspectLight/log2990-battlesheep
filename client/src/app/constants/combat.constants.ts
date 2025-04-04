export const COMBAT_NOTIFICATION_TIMEOUT = 3000;

export const getCombatVictoryMessage = (winnerName: string): string => `${winnerName} a remporté le combat!`;

export const RESULT_DISPLAY_DURATION = 3000;

export const PERCENTAGE_MULTIPLIER = 100;

import { MessageGeneratorFn } from '@app/types/combat.type';

import { CombatEndReasonType } from '@common/dtos/combat-event.dto';

export const COMBAT_END_MESSAGES: Record<CombatEndReasonType, string> = {
    [CombatEndReasonType.PlayerVictory]: 'Combat terminé par victoire',
    [CombatEndReasonType.PlayerEvasion]: 'Combat terminé par évasion réussie',
    [CombatEndReasonType.PlayerAbandonment]: 'Combat terminé car un joueur a quitté',
};

export const ACTION_RESULT_MESSAGES = {
    playerAttackSuccess: 'Votre attaque a réussi !',
    playerAttackFailure: 'Votre attaque a échoué !',
    playerEvasionSuccess: 'Vous vous êtes évadé avec succès !',
    playerEvasionFailure: "Votre tentative d'évasion a échoué !",
    opponentAttackSuccess: "L'attaque de l'adversaire a réussi !",
    opponentAttackFailure: "L'attaque de l'adversaire a échoué !",
    opponentEvasionSuccess: "L'adversaire s'est évadé !",
    opponentEvasionFailure: "La tentative d'évasion de l'adversaire a échoué !",
    automaticAttackSuccess: 'Attaque auto : Réussie !',
    automaticAttackFailure: 'Attaque auto : Échouée !',
} as const;

export const DEFAULT_COMBAT_END_MESSAGE = 'Combat terminé';

export const COMBAT_END_PERSONALIZED_MESSAGES: Record<CombatEndReasonType, MessageGeneratorFn> = {
    [CombatEndReasonType.PlayerVictory]: ({ winnerId, currentPlayerId }) => {
        if (!winnerId) return DEFAULT_COMBAT_END_MESSAGE;

        return winnerId === currentPlayerId ? 'Vous avez gagné le combat !' : 'Vous avez perdu le combat.';
    },
    [CombatEndReasonType.PlayerEvasion]: ({ loserId, currentPlayerId }) => {
        if (!loserId) return 'Combat terminé par évasion';

        return loserId === currentPlayerId ? 'Vous vous êtes échappé du combat' : "Votre adversaire s'est échappé";
    },
    [CombatEndReasonType.PlayerAbandonment]: ({ loserId, currentPlayerId }) => {
        if (!loserId) return 'Combat terminé - un joueur a quitté';

        return loserId === currentPlayerId ? 'Vous avez abandonné le combat' : 'Votre adversaire a abandonné le combat';
    },
};

export const ACTION_RESULT_DISPLAY_DURATION = 2000;
