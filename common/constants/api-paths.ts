export const API_PATHS = {
    games: {
        base: '/games',
        byId: (id: string) => `/games/${id}`,
        displays: '/games/displays',
        visibility: (id: string) => `/games/${id}/visibility`,
    },
    queryParams: {
        visibility: 'visibility',
    },
};
