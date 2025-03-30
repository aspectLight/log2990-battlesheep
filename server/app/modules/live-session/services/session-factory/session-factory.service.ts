import { GameService } from '@app/modules/game/services/game.service';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { AccessCodeService } from '@app/modules/live-session/services/access-code/access-code.service';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class SessionFactoryService {
    private readonly logger = new Logger(SessionFactoryService.name);

    constructor(
        private readonly accessCodeService: AccessCodeService,
        private readonly gameService: GameService,
    ) {}

    async createLobby(params: LobbyCreationParams): Promise<GameLobby> {
        this.logger.log(`Creating game lobby for host ${params.participant.id}`);

        const channelId = this.accessCodeService.generateUniqueCode();
        this.logger.log(`Generated access code: ${channelId} for lobby`);

        let maxPlayers = 4;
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
            isInLiveMode: false,
        };

        this.logger.log(`Created game lobby with channel ID ${gameLobby.channelId} for host ${params.participant.id}`);
        return gameLobby;
    }
}
