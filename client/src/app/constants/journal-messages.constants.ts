import { JournalEventType } from '@app/enums/journal.enum';
import { CombatMessageParams } from '@app/interfaces/combat/commentary.interface';
import { AttackDetails } from '@app/interfaces/combat/dice.interface';
import { CombatEndReasonType } from '@common/dtos/combat-event.dto';

export const DEFAULT_DICE_SIDES = 4;
export const DICE_EMOJI = '🎲';

export const GAME_END_DELAY = 300;
export const COMBAT_COMPLETION_DELAY = 250;

const formatAttackDetails = (details: AttackDetails): string => {
    const { attackBase, attackRoll, attackSides, defenseBase, defenseRoll, defenseSides, isSuccess } = details;

    return (
        ` [(${attackBase} + ${DICE_EMOJI}${attackRoll}/${attackSides}) - ` +
        `(${defenseBase} + ${DICE_EMOJI}${defenseRoll}/${defenseSides}) ${isSuccess ? '>' : '≤'} 0]`
    );
};

export const JOURNAL_MESSAGES = {
    turn: {
        yourTurn: "C'est à votre tour de jouer",
        playerTurn: (playerName: string) => `C'est au tour de ${playerName}`,
    },
    gameEnd: {
        youWon: 'Le jeu est terminé. Vous avez gagné!',
        youWonAgainst: (defeatedPlayers: string) => `Le jeu est terminé. Vous avez gagné contre ${defeatedPlayers}!`,
        playerWon: (playerName: string) => `Le jeu est terminé. Le gagnant est ${playerName}`,
        playerWonAgainst: (playerName: string, defeatedPlayers: string) => `Le jeu est terminé. ${playerName} a gagné contre ${defeatedPlayers}`,
        youLostTo: (winnerName: string) => `Le jeu est terminé. Vous avez perdu contre ${winnerName}`,
    },
    combatStart: {
        youInitiated: (defenderName: string) => `Vous avez commencé un combat contre ${defenderName}`,
        againstYou: (attackerName: string) => `${attackerName} a commencé un combat contre vous`,
        betweenPlayers: (attackerName: string, defenderName: string) => `Un combat a commencé entre ${attackerName} et ${defenderName}`,
    },
    combatTurn: {
        yourTurn: "C'est à votre tour d'attaquer ou de vous évader",
        playerTurn: (playerName: string) => `C'est au tour de ${playerName} d'attaquer ou de s'évader`,
    },
    attack: {
        youSucceeded: (defenderName: string, combatData: CombatMessageParams) => {
            const details: AttackDetails = {
                attackBase: combatData.attackBase,
                attackRoll: combatData.attackRoll,
                attackSides: combatData.attackSides,
                defenseBase: combatData.defenseBase,
                defenseRoll: combatData.defenseRoll,
                defenseSides: combatData.defenseSides,
                isSuccess: true,
            };
            return `Vous avez réussi à attaquer ${defenderName}${formatAttackDetails(details)}`;
        },
        youFailed: (defenderName: string, combatData: CombatMessageParams) => {
            const details: AttackDetails = {
                attackBase: combatData.attackBase,
                attackRoll: combatData.attackRoll,
                attackSides: combatData.attackSides,
                defenseBase: combatData.defenseBase,
                defenseRoll: combatData.defenseRoll,
                defenseSides: combatData.defenseSides,
                isSuccess: false,
            };
            return `Vous avez échoué à attaquer ${defenderName}${formatAttackDetails(details)}`;
        },
        againstYouSucceeded: (attackerName: string, combatData: CombatMessageParams) => {
            const details: AttackDetails = {
                attackBase: combatData.attackBase,
                attackRoll: combatData.attackRoll,
                attackSides: combatData.attackSides,
                defenseBase: combatData.defenseBase,
                defenseRoll: combatData.defenseRoll,
                defenseSides: combatData.defenseSides,
                isSuccess: true,
            };
            return `${attackerName} a réussi à vous attaquer${formatAttackDetails(details)}`;
        },
        againstYouFailed: (attackerName: string, combatData: CombatMessageParams) => {
            const details: AttackDetails = {
                attackBase: combatData.attackBase,
                attackRoll: combatData.attackRoll,
                attackSides: combatData.attackSides,
                defenseBase: combatData.defenseBase,
                defenseRoll: combatData.defenseRoll,
                defenseSides: combatData.defenseSides,
                isSuccess: false,
            };
            return `${attackerName} a échoué à vous attaquer${formatAttackDetails(details)}`;
        },
        playerSucceeded: (attackerName: string, defenderName: string, combatData: CombatMessageParams) => {
            const details: AttackDetails = {
                attackBase: combatData.attackBase,
                attackRoll: combatData.attackRoll,
                attackSides: combatData.attackSides,
                defenseBase: combatData.defenseBase,
                defenseRoll: combatData.defenseRoll,
                defenseSides: combatData.defenseSides,
                isSuccess: true,
            };
            return `${attackerName} a réussi à attaquer ${defenderName}${formatAttackDetails(details)}`;
        },
        playerFailed: (attackerName: string, defenderName: string, combatData: CombatMessageParams) => {
            const details: AttackDetails = {
                attackBase: combatData.attackBase,
                attackRoll: combatData.attackRoll,
                attackSides: combatData.attackSides,
                defenseBase: combatData.defenseBase,
                defenseRoll: combatData.defenseRoll,
                defenseSides: combatData.defenseSides,
                isSuccess: false,
            };
            return `${attackerName} a échoué à attaquer ${defenderName}${formatAttackDetails(details)}`;
        },
    },
    evasion: {
        youSucceeded: (defenderName: string) => `Vous avez réussi à vous évader de ${defenderName}`,
        youFailed: (defenderName: string) => `Vous avez échoué à vous évader de ${defenderName}`,
        againstYouSucceeded: (attackerName: string) => `${attackerName} a réussi à s'évader de vous`,
        againstYouFailed: (attackerName: string) => `${attackerName} a échoué à s'évader de vous`,
        playerSucceeded: (attackerName: string, defenderName: string) => `${attackerName} a réussi à s'évader de ${defenderName}`,
        playerFailed: (attackerName: string, defenderName: string) => `${attackerName} a échoué à s'évader de ${defenderName}`,
    },
    combatEnd: {
        youWon: 'Le combat est terminé. Vous avez gagné!',
        youLost: (winnerName: string) => `Le combat est terminé. Vous avez perdu contre ${winnerName}`,
        playerWon: (winnerName: string) => `Le combat est terminé. Le gagnant est ${winnerName}`,
        betweenPlayersWithWinner: (attackerName: string, defenderName: string, winnerName: string) =>
            `Le combat entre ${attackerName} et ${defenderName} est terminé. Le gagnant est ${winnerName}`,

        youEvaded: (opponentName: string) => `Le combat est terminé. Vous vous êtes évadé de ${opponentName}`,
        opponentEvaded: (evaderName: string) => `Le combat est terminé. ${evaderName} s'est évadé de vous`,
        playerEvaded: (attackerName: string, defenderName: string, evaderName: string) =>
            `Le combat entre ${attackerName} et ${defenderName} est terminé. ${evaderName} s'est évadé de ${
                evaderName === attackerName ? defenderName : attackerName
            }`,

        opponentAbandoned: (abandonerName: string) => `Le combat est terminé. ${abandonerName} a abandonné, vous gagnez par défaut`,
        youAbandoned: (opponentName: string) => `Vous avez abandonné le combat contre ${opponentName}`,
        playerAbandoned: (attackerName: string, defenderName: string, abandonerName: string) =>
            `Le combat entre ${attackerName} et ${defenderName} est terminé. ${abandonerName} a abandonné`,

        generic: 'Le combat est terminé',
    },
    door: {
        youOpened: 'Vous avez ouvert la porte',
        youClosed: 'Vous avez fermé la porte',
        playerOpened: (playerName: string) => `${playerName} a ouvert la porte`,
        playerClosed: (playerName: string) => `${playerName} a fermé la porte`,
        opened: 'La porte a été ouverte',
        closed: 'La porte a été fermée',
    },
    debugMode: {
        youEnabled: 'Vous avez activé le mode debug',
        youDisabled: 'Vous avez désactivé le mode debug',
        adminEnabled: "Le mode debug a été activé par l'admin",
        adminDisabled: "Le mode debug a été désactivé par l'admin",
    },
    player: {
        left: (playerName: string) => `${playerName} a quitté le jeu`,
        kicked: (playerName: string) => `${playerName} a été expulsé du jeu par l'admin`,
        abandoned: (playerName: string) => `${playerName} a abandonné le jeu`,
    },
    items: {
        youPickedUp: (itemName: string) => `Vous avez ramassé un(e) ${itemName}`,
        playerPickedUp: (playerName: string, itemName: string) => `${playerName} a ramassé un(e) ${itemName}`,
        inventoryFull: (itemName: string) => `Votre inventaire est plein. Choisissez un objet à jeter ou refusez le(a) ${itemName}`,
        itemSwapped: 'Vous avez échangé un objet dans votre inventaire',
    },
};

export const COMBAT_END_MESSAGE_HANDLERS = {
    [CombatEndReasonType.PlayerVictory]: () => JOURNAL_MESSAGES.combatEnd.youWon,
    [CombatEndReasonType.PlayerEvasion]: () => JOURNAL_MESSAGES.combatEnd.youEvaded,
    [CombatEndReasonType.PlayerAbandonment]: () => JOURNAL_MESSAGES.combatEnd.opponentAbandoned,
    default: () => JOURNAL_MESSAGES.combatEnd.generic,
};

export const GLOBAL_NOTIFICATION_TYPES: JournalEventType[] = [
    JournalEventType.GameEnd,
    JournalEventType.DebugModeOn,
    JournalEventType.DebugModeOff,
    JournalEventType.ItemPickup,
    JournalEventType.InventoryFull,
    JournalEventType.ItemSwapped,
];
