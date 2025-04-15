import { GameService } from '@app/modules/game/services/game.service';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby.model';
import { AccessCodeService } from '@app/modules/live-session/services/access-code/access-code.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SessionFactoryService {
    constructor(
        private readonly accessCodeService: AccessCodeService,
        private readonly gameService: GameService,
    ) {}

    async createLobby(params: LobbyCreationParams): Promise<GameLobby> {
        const channelId = this.accessCodeService.generateUniqueCode();

        const maxPlayers = await this.gameService.getGameMaxPlayer(params.gameTemplateId);

        const gameLobby: GameLobby = {
            channelId,
            gameTemplateId: params.gameTemplateId,
            hostId: params.participant.id,
            players: [params.participant],
            maxPlayers,
            isInLiveMode: false,
        };

        return gameLobby;
    }
}
