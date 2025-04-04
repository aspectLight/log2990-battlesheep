export const PROJECT_METADATA = {
    title: 'BattleSheep',
    teamName: 'Equipe 111',
    teamMembers: [{ name: 'Luc Moulot' }, { name: 'Rime Laalaj' }, { name: 'Ahmed Sami Benabbou' }],
} as const;

export const PLAYER_LABELS = {
    waitingPlayer: 'Joueur en attente',
    host: 'Hôte',
    you: 'Vous',
    unknownPlayer: 'Participant inconnu',
} as const;

export const STORAGE_KEYS = {
    pageVisited: 'waiting_room_visited',
    lastPath: 'last_page_path',
} as const;

export const STORAGE_VALUES = {
    visited: 'true',
} as const;

export const GAME_MODE_META = {
    classic: {
        icon: 'videogame_asset',
        description: 'Gagnez 3 combats pour remporter la partie',
        tooltip: 'Victoire après 3 combats gagnés',
    },
    ctf: {
        icon: 'flag',
        description: 'Capturez le drapeau ennemi pour gagner',
        tooltip: 'Capturez le drapeau ennemi pour gagner',
    },
} as const;

export const GAME_SIZE_META = {
    small: {
        icon: 'photo_size_select_small',
        tooltip: 'Plateau 10x10 - Max 2 joueurs',
        gridSize: '10x10',
        maxPlayers: 2,
    },
    medium: {
        icon: 'photo_size_select_actual',
        tooltip: 'Plateau 15x15 - Max 4 joueurs',
        gridSize: '15x15',
        maxPlayers: 4,
    },
    large: {
        icon: 'photo_size_select_large',
        tooltip: 'Plateau 20x20 - Max 6 joueurs',
        gridSize: '20x20',
        maxPlayers: 6,
    },
} as const;
