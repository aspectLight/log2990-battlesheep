type DtoType = 'gameDto' | 'displayGameDto' | 'visibilityDto' | 'liveSessionDto';

export const GAME_PROJECTION = {
    _id: 1,
    mode: 1,
    size: 1,
    name: 1,
    description: 1,
    tiles: 1,
    items: 1,
} as const;

export const DISPLAY_GAME_PROJECTION = {
    _id: 1,
    name: 1,
    mode: 1,
    size: 1,
    description: 1,
    mapImageUrl: 1,
    lastModified: 1,
    visibility: 1,
} as const;

export const VISIBILITY_PROJECTION = {
    _id: 1,
    visibility: 1,
} as const;

export const LIVE_SESSION_PROJECTION = {
    size: 1,
    tiles: 1,
    items: 1,
} as const;

const DTO_PROJECTIONS: Record<DtoType, Record<string, 1>> = {
    gameDto: GAME_PROJECTION,
    displayGameDto: DISPLAY_GAME_PROJECTION,
    visibilityDto: VISIBILITY_PROJECTION,
    liveSessionDto: LIVE_SESSION_PROJECTION,
};

export function getProjection(type: DtoType): Record<string, 1> {
    return DTO_PROJECTIONS[type];
}
