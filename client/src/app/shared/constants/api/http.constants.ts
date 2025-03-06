import { environment } from 'src/environments/environment';

export const apiRoutes = {
    games: `${environment.serverUrl}/games`,
} as const;
