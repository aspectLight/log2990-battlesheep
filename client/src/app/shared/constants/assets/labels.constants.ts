import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

export const TILE_BUTTON_LABELS: Record<TileType, string> = {
    [TileType.Water]: 'Eau',
    [TileType.Door]: 'Porte',
    [TileType.Wall]: 'Mur',
    [TileType.Ice]: 'Glace',
    [TileType.Grass]: 'Herbe',
} as const;

export const TILE_BUTTON_TITLES: Record<TileType, string> = {
    [TileType.Water]: "Appliquer tuile d'eau",
    [TileType.Door]: 'Placer une porte',
    [TileType.Wall]: 'Appliquer tuile de mur',
    [TileType.Ice]: 'Appliquer tuile de glace',
    [TileType.Grass]: "Appliquer tuile d'herbe",
} as const;

export const ITEM_LABELS: Record<ItemType, string> = {
    [ItemType.Potion]: 'Potion',
    [ItemType.Trap]: 'Piège',
    [ItemType.Switch]: 'Interrupteur',
    [ItemType.Gate]: 'Portail',
    [ItemType.Booster]: 'Booster',
    [ItemType.SpawnPoint]: 'Point de départ',
    [ItemType.Bone]: 'Os',
    [ItemType.Earthquake]: 'Tremblement',
    [ItemType.Flag]: 'Drapeau',
} as const;

export const VALIDATION_MESSAGES = {
    boardNotInitialized: "Le plateau n'est pas initialisé",
    flagRequirement: 'Le mode Capture The Flag nécessite exactement un drapeau',
    spawnPointRequirements: 'Nombre incorrect de points de réapparition pour la taille de carte sélectionnée',
    minimumItemsRequirements: "Pas assez d'objets placés sur le plateau",
    doorRequirements: 'Certaines portes ne sont pas correctement connectées aux murs',
    surfaceRequirements: 'Plus de 50% du plateau doit être une surface accessible',
    accessibility: 'Toutes les tuiles accessibles doivent être connectées',
    invalidMetadata: 'Veuillez compléter correctement le formulaire de métadonnées du jeu',
} as const;

export const PROJECT_METADATA = {
    title: 'BattleSheep',
    teamName: 'Equipe 111',
    teamMembers: [{ name: 'Jamoussi Ilyes' }, { name: 'Luc Moulot' }, { name: 'Rime Laalaj' }, { name: 'Ahmed Sami Benabbou' }],
} as const;
