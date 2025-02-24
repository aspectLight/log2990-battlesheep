import { GameSize } from '@shared/enums/game-size.enum';
import { ItemType } from '@shared/enums/item.enum';

export const BOARD_SIZES = {
    [GameSize.Small]: {
        size: GameSize.Small,
        requiredItems: 5,
    },
    [GameSize.Medium]: {
        size: GameSize.Medium,
        requiredItems: 8,
    },
    [GameSize.Large]: {
        size: GameSize.Large,
        requiredItems: 12,
    },
} as const;

export const SPAWN_POINTS_REQUIREMENTS_BY_SIZE: Record<GameSize, { type: ItemType; stock: number }[]> = {
    [GameSize.Small]: [{ type: ItemType.SpawnPoint, stock: 2 }],
    [GameSize.Medium]: [{ type: ItemType.SpawnPoint, stock: 4 }],
    [GameSize.Large]: [{ type: ItemType.SpawnPoint, stock: 6 }],
};

export const BONE_REQUIREMENTS_BY_SIZE: Record<GameSize, { type: ItemType; stock: number }[]> = {
    [GameSize.Small]: [{ type: ItemType.Bone, stock: 2 }],
    [GameSize.Medium]: [{ type: ItemType.Bone, stock: 4 }],
    [GameSize.Large]: [{ type: ItemType.Bone, stock: 6 }],
};
