import { CommentaryCategory, CommentaryMessageType } from '@app/enums/combat-commentary.enum';
import { CombatAction } from '@app/enums/combat.enum';
import { CombatEndReasonType } from '@common/dtos/combat-event.dto';

export const COMMENTARY_ICON_MAP: Record<CommentaryMessageType, string> = {
    // Combat status icons
    [CommentaryMessageType.CombatStart]: 'fa fa-crosshairs',
    [CommentaryMessageType.PlayerVictory]: 'fa fa-trophy',
    [CommentaryMessageType.PlayerDefeat]: 'fa fa-thumbs-down',
    [CommentaryMessageType.CombatTimeout]: 'fa fa-clock-o',
    [CommentaryMessageType.PlayerEvasion]: 'fa fa-sign-out',
    [CommentaryMessageType.OpponentEvasion]: 'fa fa-sign-out',

    // Turn icons
    [CommentaryMessageType.PlayerTurnStart]: 'fa fa-user',
    [CommentaryMessageType.OpponentTurnStart]: 'fa fa-user-o',

    // Action icons
    [CommentaryMessageType.PlayerAttackSuccess]: 'fa fa-gavel',
    [CommentaryMessageType.PlayerAttackFailure]: 'fa fa-times-circle',
    [CommentaryMessageType.OpponentAttackSuccess]: 'fa fa-gavel',
    [CommentaryMessageType.OpponentAttackFailure]: 'fa fa-times-circle',
    [CommentaryMessageType.PlayerEvadeSuccess]: 'fa fa-shield',
    [CommentaryMessageType.PlayerEvadeFailure]: 'fa fa-shield fa-flip-horizontal',
    [CommentaryMessageType.OpponentEvadeSuccess]: 'fa fa-shield',
    [CommentaryMessageType.OpponentEvadeFailure]: 'fa fa-shield fa-flip-horizontal',

    // Health icons
    [CommentaryMessageType.PlayerLowHealth]: 'fa fa-heart-o',
    [CommentaryMessageType.OpponentLowHealth]: 'fa fa-heart-o',

    // Strategy icons
    [CommentaryMessageType.StrategicAttack]: 'fa fa-lightbulb-o',
    [CommentaryMessageType.StrategicEvade]: 'fa fa-lightbulb-o',
    [CommentaryMessageType.CriticalMoment]: 'fa fa-exclamation-triangle',
};

export const COMMENTARY_CATEGORY_ICON_MAP: Record<CommentaryCategory, string> = {
    [CommentaryCategory.CombatStatus]: 'fa fa-flag',
    [CommentaryCategory.Turn]: 'fa fa-hourglass-half',
    [CommentaryCategory.Action]: 'fa fa-bolt',
    [CommentaryCategory.Health]: 'fa fa-heartbeat',
    [CommentaryCategory.Strategy]: 'fa fa-chess-board',
};

export const CATEGORY_DISPLAY_NAMES: Record<CommentaryCategory, string> = {
    [CommentaryCategory.CombatStatus]: 'État du Combat',
    [CommentaryCategory.Turn]: 'Tour',
    [CommentaryCategory.Action]: 'Action',
    [CommentaryCategory.Health]: 'Santé',
    [CommentaryCategory.Strategy]: 'Stratégie',
};

// CSS class mapping for message categories
export const CATEGORY_CLASS_MAP: Record<CommentaryCategory, string> = {
    [CommentaryCategory.CombatStatus]: 'combat-status-message',
    [CommentaryCategory.Turn]: 'turn-message',
    [CommentaryCategory.Action]: 'action-message',
    [CommentaryCategory.Health]: 'health-message',
    [CommentaryCategory.Strategy]: 'strategy-message',
};

// CSS class modifiers for message styling
export const SUCCESS_MESSAGE_CLASS = 'success-message';
export const DANGER_MESSAGE_CLASS = 'danger-message';

// Messages that should have 'success' styling
export const SUCCESS_MESSAGE_TYPES: CommentaryMessageType[] = [
    CommentaryMessageType.PlayerVictory,
    CommentaryMessageType.PlayerEvasion,
    CommentaryMessageType.PlayerAttackSuccess,
    CommentaryMessageType.PlayerEvadeSuccess,
    CommentaryMessageType.OpponentAttackFailure,
    CommentaryMessageType.OpponentEvadeFailure,
];

export const DANGER_MESSAGE_TYPES: CommentaryMessageType[] = [
    CommentaryMessageType.PlayerDefeat,
    CommentaryMessageType.OpponentEvasion,
    CommentaryMessageType.PlayerAttackFailure,
    CommentaryMessageType.PlayerEvadeFailure,
    CommentaryMessageType.OpponentAttackSuccess,
    CommentaryMessageType.OpponentEvadeSuccess,
];

export const SCROLL_THRESHOLD = 5;

// Health thresholds and timing settings
export const LOW_HEALTH_THRESHOLD = 0.25;
export const MEDIUM_HEALTH_THRESHOLD = 0.5;
export const CLOSE_HEALTH_DIFFERENCE = 0.1;
export const HEALTH_CHECK_INTERVAL = 3000;
export const TURN_THRESHOLD = 5;
export const STRATEGIC_ADVICE_CHANCE = 0.3;
export const HEALTH_WARNING_CHANCE = 0.5;
export const MAX_COMMENTARY_MESSAGES = 10;

// Maps for commentary message types
export enum CombatActor {
    Player = 'player',
    Opponent = 'opponent',
}

export const ACTION_MESSAGE_MAP: Record<CombatAction, Record<CombatActor, Record<string, CommentaryMessageType>>> = {
    [CombatAction.Attack]: {
        [CombatActor.Player]: {
            true: CommentaryMessageType.PlayerAttackSuccess,
            false: CommentaryMessageType.PlayerAttackFailure,
        },
        [CombatActor.Opponent]: {
            true: CommentaryMessageType.OpponentAttackSuccess,
            false: CommentaryMessageType.OpponentAttackFailure,
        },
    },
    [CombatAction.Evade]: {
        [CombatActor.Player]: {
            true: CommentaryMessageType.PlayerEvadeSuccess,
            false: CommentaryMessageType.PlayerEvadeFailure,
        },
        [CombatActor.Opponent]: {
            true: CommentaryMessageType.OpponentEvadeSuccess,
            false: CommentaryMessageType.OpponentEvadeFailure,
        },
    },
};

export const COMBAT_END_MESSAGE_MAP: Record<CombatEndReasonType, (isWinner: boolean) => CommentaryMessageType> = {
    [CombatEndReasonType.PlayerVictory]: (isWinner) => (isWinner ? CommentaryMessageType.PlayerVictory : CommentaryMessageType.PlayerDefeat),
    [CombatEndReasonType.PlayerEvasion]: (isWinner) => (isWinner ? CommentaryMessageType.PlayerEvasion : CommentaryMessageType.OpponentEvasion),
    [CombatEndReasonType.PlayerAbandonment]: () => CommentaryMessageType.CombatTimeout,
};

export const COMMENTARY_CATEGORIES: Record<CommentaryMessageType, CommentaryCategory> = {
    [CommentaryMessageType.CombatStart]: CommentaryCategory.CombatStatus,
    [CommentaryMessageType.PlayerTurnStart]: CommentaryCategory.Turn,
    [CommentaryMessageType.OpponentTurnStart]: CommentaryCategory.Turn,
    [CommentaryMessageType.PlayerAttackSuccess]: CommentaryCategory.Action,
    [CommentaryMessageType.PlayerAttackFailure]: CommentaryCategory.Action,
    [CommentaryMessageType.OpponentAttackSuccess]: CommentaryCategory.Action,
    [CommentaryMessageType.OpponentAttackFailure]: CommentaryCategory.Action,
    [CommentaryMessageType.PlayerEvadeSuccess]: CommentaryCategory.Action,
    [CommentaryMessageType.PlayerEvadeFailure]: CommentaryCategory.Action,
    [CommentaryMessageType.OpponentEvadeSuccess]: CommentaryCategory.Action,
    [CommentaryMessageType.OpponentEvadeFailure]: CommentaryCategory.Action,
    [CommentaryMessageType.PlayerVictory]: CommentaryCategory.CombatStatus,
    [CommentaryMessageType.PlayerDefeat]: CommentaryCategory.CombatStatus,
    [CommentaryMessageType.CombatTimeout]: CommentaryCategory.CombatStatus,
    [CommentaryMessageType.PlayerEvasion]: CommentaryCategory.CombatStatus,
    [CommentaryMessageType.OpponentEvasion]: CommentaryCategory.CombatStatus,
    [CommentaryMessageType.PlayerLowHealth]: CommentaryCategory.Health,
    [CommentaryMessageType.OpponentLowHealth]: CommentaryCategory.Health,
    [CommentaryMessageType.StrategicAttack]: CommentaryCategory.Strategy,
    [CommentaryMessageType.StrategicEvade]: CommentaryCategory.Strategy,
    [CommentaryMessageType.CriticalMoment]: CommentaryCategory.Strategy,
};

export const COMMENTARY_MESSAGES: Record<CommentaryMessageType, string> = {
    [CommentaryMessageType.CombatStart]: 'Le combat commence ! Préparez-vous à la bataille !',
    [CommentaryMessageType.PlayerTurnStart]: "C'est à vous d'attaquer ! Choisissez votre stratégie...",
    [CommentaryMessageType.OpponentTurnStart]: "L'adversaire prépare son action. Restez vigilant !",
    [CommentaryMessageType.PlayerAttackSuccess]: 'Bien joué ! Continuez comme ça pour gagner !',
    [CommentaryMessageType.PlayerAttackFailure]: 'Dommage, vous avez raté. Gardez votre concentration !',
    [CommentaryMessageType.OpponentAttackSuccess]: 'Aïe ! Votre adversaire frappe fort. Réagissez !',
    [CommentaryMessageType.OpponentAttackFailure]: 'Votre adversaire a manqué son attaque. Profitez de cette ouverture !',
    [CommentaryMessageType.PlayerEvadeSuccess]: 'Excellente évasion ! Vous avez évité le danger !',
    [CommentaryMessageType.PlayerEvadeFailure]: "Votre tentative d'évasion a échoué. Tenez bon !",
    [CommentaryMessageType.OpponentEvadeSuccess]: "Votre adversaire a esquivé l'attaque. Soyez plus précis !",
    [CommentaryMessageType.OpponentEvadeFailure]: "L'adversaire a tenté de s'évader sans succès. Maintenez la pression !",
    [CommentaryMessageType.PlayerVictory]: 'Victoire ! Vous avez triomphé dans ce combat !',
    [CommentaryMessageType.PlayerDefeat]: 'Défaite... Vous ferez mieux la prochaine fois !',
    [CommentaryMessageType.CombatTimeout]: 'Temps écoulé ! Le combat est terminé.',
    [CommentaryMessageType.PlayerEvasion]: 'Vous avez réussi à vous échapper du combat !',
    [CommentaryMessageType.OpponentEvasion]: "Votre adversaire s'est enfui du combat !",
    [CommentaryMessageType.PlayerLowHealth]: 'Attention, votre santé est faible ! Envisagez de vous évader !',
    [CommentaryMessageType.OpponentLowHealth]: "L'adversaire est affaibli ! C'est le moment d'attaquer !",
    [CommentaryMessageType.StrategicAttack]: 'Une attaque stratégique pourrait être décisive maintenant !',
    [CommentaryMessageType.StrategicEvade]: "L'évasion peut être une option sage dans votre situation !",
    [CommentaryMessageType.CriticalMoment]: "Moment critique ! Votre prochaine action peut déterminer l'issue du combat !",
};
