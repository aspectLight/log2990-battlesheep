import { GameService } from '@app/modules/game/services/game.service';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { Injectable, Logger } from '@nestjs/common';
import { AccessCodeService } from './access-code.service';

/**
 * Service responsible for creating different types of game lobbies
 */
@Injectable()
export class SessionFactoryService {
    private readonly logger = new Logger(SessionFactoryService.name);

    constructor(
        private readonly accessCodeService: AccessCodeService,
        private readonly gameService: GameService,
    ) {}

    /**
     * Create a game lobby
     * @param params Parameters for creating the lobby
     * @returns The created game lobby
     */
    async createLobby(params: LobbyCreationParams): Promise<GameLobby> {
        this.logger.log(`Creating game lobby for host ${params.participant.id}`);

        // Generate the access code here in the factory
        const channelId = this.accessCodeService.generateUniqueCode();
        this.logger.log(`Generated access code: ${channelId} for lobby`);

        let maxPlayers = 4; // Default fallback value
        try {
            maxPlayers = await this.gameService.getGameMaxPlayer(params.gameTemplateId);
        } catch (error) {
            const errorMsg = error instanceof Error ? error.message : String(error);
            this.logger.warn(`Failed to get max players for game template ${params.gameTemplateId}: ${errorMsg}. ` + 'Using default value.');
        }

        const gameLobby: GameLobby = {
            channelId,
            gameTemplateId: params.gameTemplateId,
            hostId: params.participant.id,
            players: [params.participant],
            maxPlayers,
        };

        this.logger.log(`Created game lobby with channel ID ${gameLobby.channelId} for host ${params.participant.id}`);
        return gameLobby;
    }
}
