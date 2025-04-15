import { TileImage } from '@app/types/image.type';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

export const TILE_IMAGES_PATHS: Record<TileType, TileImage> = {
    [TileType.Water]: './assets/shared/tiles/water.jpg',
    [TileType.Wall]: './assets/shared/tiles/wall.jpg',
    [TileType.Ice]: './assets/shared/tiles/ice.jpg',
    [TileType.Door]: {
        open: './assets/shared/tiles/door-open.jpg',
        closed: './assets/shared/tiles/door-closed.jpg',
    },
    [TileType.Grass]: './assets/shared/tiles/grass.jpg',
} as const;

export const ITEM_IMAGES_PATHS: Record<ItemType, string> = {
    [ItemType.Potion]: './assets/shared/items/potion.png',
    [ItemType.Boat]: './assets/shared/items/boat.png',
    [ItemType.WaterSword]: './assets/shared/items/water-sword.png',
    [ItemType.FlyingBoots]: './assets/shared/items/flying-boots.png',
    [ItemType.Booster]: './assets/shared/items/booster.png',
    [ItemType.SpawnPoint]: './assets/shared/items/spawn-point.png',
    [ItemType.Random]: './assets/shared/items/random.png',
    [ItemType.IceShield]: './assets/shared/items/ice-shield.png',
    [ItemType.Flag]: './assets/shared/items/flag.png',
} as const;

export const AVATAR_IMAGES_PATHS: Record<Avatar, string> = {
    [Avatar.BlueArcher]: './assets/shared/avatars/blue-archer.gif',
    [Avatar.BluePawn]: './assets/shared/avatars/blue-pawn.gif',
    [Avatar.BlueWarrior]: './assets/shared/avatars/blue-warrior.gif',
    [Avatar.Dead]: './assets/shared/avatars/dead.gif',
    [Avatar.GoblinTnt]: './assets/shared/avatars/goblin-tnt.gif',
    [Avatar.GoblinTorch]: './assets/shared/avatars/goblin-torch.gif',
    [Avatar.RedPawn]: './assets/shared/avatars/red-pawn.gif',
    [Avatar.RedWarrior]: './assets/shared/avatars/red-warrior.gif',
    [Avatar.Sheep]: './assets/shared/avatars/sheep.gif',
    [Avatar.YellowPawn]: './assets/shared/avatars/yellow-pawn.gif',
    [Avatar.YellowWarrior]: './assets/shared/avatars/yellow-warrior.gif',
} as const;

export const VISIBILITY_ICON = {
    visible: 'visibility',
    hidden: 'visibility_off',
} as const;

export const ACTION_ICONS: Record<GameplayActionType, string> = {
    [GameplayActionType.AttackPlayer]: 'sword-icon',
    [GameplayActionType.ToggleDoor]: 'door-open-icon',
} as const;
