import { CombatResult } from '@app/modules/live-session/interfaces/combat.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { PlayerManager } from '@app/modules/live-session/services/player-manager.service';
import { PlayerMovementFacadeService } from '@app/modules/live-session/services/player-movement-facade.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class CombatService {
    private readonly logger = new Logger(CombatService.name);

    constructor(
        private readonly playerManager: PlayerManager,
        private readonly playerMovementService: PlayerMovementFacadeService,
    ) {}

    processCombat(attacker: SessionParticipant, defender: SessionParticipant, channelId: string, allPlayers: SessionParticipant[]): CombatResult {
        this.logger.log(`Processing combat between ${attacker.id} (attacker) and ${defender.id} (defender)`);

        this.playerManager.updateAttributes(channelId, defender.id, { [Attribute.Health]: 0 });

        this.playerManager.incrementCombatsWon(channelId, attacker.id);

        this.playerManager.decrementActionsPerRound(channelId, defender.id);

        const respawnResult = this.playerMovementService.handleCombatRespawn(channelId, defender.id, allPlayers);

        let newPosition: GridCoordinate;
        if (respawnResult.success && respawnResult.newPosition) {
            newPosition = respawnResult.newPosition;
        } else {
            newPosition = defender.spawnPoint;

            this.playerManager.updatePosition(channelId, defender.id, defender.spawnPoint);
            this.logger.warn(`Respawn handling failed for player ${defender.id}, using default spawn point`);
        }

        this.logger.log(`Combat result: ${attacker.id} won, ${defender.id} will respawn at ${JSON.stringify(newPosition)}`);

        const updatedAttacker = this.playerManager.getPlayer(channelId, attacker.id) || { ...attacker, combatsWon: attacker.combatsWon + 1 };
        const updatedDefender = this.playerManager.getPlayer(channelId, defender.id) || {
            ...defender,
            attributes: { ...defender.attributes, [Attribute.Health]: 0 },
            position: newPosition,
        };

        return {
            attacker: updatedAttacker,
            defender: updatedDefender,
            winnerId: attacker.id,
            newPosition,
        };
    }
}
