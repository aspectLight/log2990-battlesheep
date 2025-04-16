UTILISATION DE L'INTELLIGENCE ARTIFICIELLE DANS LE PROJET

L’intelligence artificielle (IA) a été intégrée principalement pour faciliter et optimiser la phase de tests.

POURQUOI AVOIR UTILISÉ DE L'IA POUR LES TESTS ?

Le projet ayant une logique complexe (actions des joueurs, état du jeu persistant, interactions serveur, etc.), il était difficile de couvrir manuellement tous les cas de test dans un temps raisonnable. Les raisons principales d’intégrer l’IA sont les suivantes :

Génération automatique de scénarios de test : L’IA a permis de générer des scénarios réalistes de progression dans le jeu (par exemple un joueur tentant d’utiliser une compétence invalide, etc.).

Simulation d’utilisateurs : Pour valider la stabilité du jeu, des agents IA ont été utilisés pour simuler plusieurs utilisateurs se connectant, interagissant et provoquant des événements serveur.

Économie de temps : En automatisant des cas d’usage spécifiques et la génération de données de test, l’équipe a pu se concentrer davantage sur la logique et l’expérience utilisateur.

OUTILS ET TECHNIQUES

Utilisation de ChatGPT et Claude pour générer des scripts de test.

Génération de mocks et de données aléatoires réalistes pour les entités du jeu (joueurs, inventaires, etc.).

Intégration avec Jest pour les tests unitaires.

Scripts de simulation multi-joueurs côté backend, générés avec l’aide d’un modèle d’IA pour tester la robustesse du système.

CONCLUSION

L’intégration de l’IA dans ce projet n’a pas été un gadget, mais une démarche pragmatique pour améliorer la qualité, la fiabilité et la maintenabilité de notre application. Cela nous a permis de gagner en efficacité lors du développement de notre RPG.








