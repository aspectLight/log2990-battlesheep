/**
 * Project metadata for display
 */
export const PROJECT_METADATA = {
    title: 'BattleSheep',
    teamName: 'Equipe 111',
    teamMembers: [{ name: 'Jamoussi Ilyes' }, { name: 'Luc Moulot' }, { name: 'Rime Laalaj' }, { name: 'Ahmed Sami Benabbou' }],
} as const;

/**
 * Player display labels
 */
export const PLAYER_LABELS = {
    waitingPlayer: 'Joueur en attente',
    host: 'Hôte',
    you: 'Vous',
    unknownPlayer: 'Participant inconnu',
} as const;

/**
 * Constants for storage keys used in browser storage
 */
export const STORAGE_KEYS = {
    pageVisited: 'waiting_room_visited',
    lastPath: 'last_page_path',
} as const;

/**
 * Constants for storage values used in browser storage
 */
export const STORAGE_VALUES = {
    visited: 'true',
} as const;
