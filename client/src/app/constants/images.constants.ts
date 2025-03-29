import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

type TileImage = string | { open: string; closed: string };

export const TILE_IMAGES_PATHS: Record<TileType, TileImage> = {
    [TileType.Water]: './assets/shared/tiles/water.png',
    [TileType.Wall]: './assets/shared/tiles/wall.png',
    [TileType.Ice]: './assets/shared/tiles/ice.png',
    [TileType.Door]: {
        open: './assets/shared/tiles/door-open.png',
        closed: './assets/shared/tiles/door-closed.png',
    },
    [TileType.Grass]: './assets/shared/tiles/grass.png',
} as const;

export const ITEM_IMAGES_PATHS: Record<ItemType, string> = {
    [ItemType.Potion]: './assets/shared/items/potion.png',
    [ItemType.Trap]: './assets/shared/items/trap.png',
    [ItemType.Switch]: './assets/shared/items/switch.png',
    [ItemType.Gate]: './assets/shared/items/gate.png',
    [ItemType.Booster]: './assets/shared/items/booster.png',
    [ItemType.SpawnPoint]: './assets/shared/items/spawn-point.png',
    [ItemType.Bone]: './assets/shared/items/bone.png',
    [ItemType.Earthquake]: './assets/shared/items/earthquake.png',
    [ItemType.Flag]: './assets/shared/items/flag.png',
} as const;

export const ATTRIBUTE_IMAGES_PATHS: Record<Attribute, string> = {
    [Attribute.Health]: './assets/shared/attributes/health.png',
    [Attribute.Speed]: './assets/shared/attributes/speed.png',
    [Attribute.Attack]: './assets/shared/attributes/attack.png',
    [Attribute.Defense]: './assets/shared/attributes/defense.png',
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
