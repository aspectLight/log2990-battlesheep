export const INPUT_ERROR_MESSAGES = {
    name: {
        required: 'Nom requis.',
        minlength: 'Min. 4 caracteres.',
        maxlength: 'Max. 10 caracteres.',
        pattern: 'Caracteres non valides.',
    },
};

export const GAME_CARD_ERROR_MESSAGES = {
    admin: {
        deleted: 'Ce jeu a ete supprime par un autre utilisateur.',
        visibilityConflict: 'Un autre utilisateur a modifie la visibilite de ce jeu.',
    },
    user: {
        underMaintenance: 'Ce jeu est actuellement en maintenance et ne peut pas etre accede.',
        noLongerAvailable: "Ce jeu a ete supprimé et n'est plus disponible.",
    },
};
