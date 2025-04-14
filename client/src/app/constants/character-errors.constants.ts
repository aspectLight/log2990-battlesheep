export const CHARACTER_ERROR_MESSAGES = {
    missingData: 'Les données du personnage sont manquantes',
    avatarAlreadyInUse: "L'avatar sélectionné est déjà utilisé par un autre joueur",
    noAvatarSelected: 'Aucun avatar sélectionné',
    missingRoomInfo: 'Informations de salle manquantes',
    failedToClaimAvatar: "Échec de la réclamation de l'avatar sélectionné. Il a peut-être été choisi par un autre joueur.",
    failedToConfirmCharacter: 'Échec de la confirmation du personnage : ',
    unknownError: 'Erreur inconnue',
    socketIdMissing: 'Identifiant de socket manquant',
} as const;
