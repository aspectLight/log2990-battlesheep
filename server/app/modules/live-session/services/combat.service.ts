import { CombatResult } from '@app/modules/live-session/models/combat-result.model';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { PlayerManager } from '@app/modules/live-session/services/player-manager.service';
import { PlayerMovementService } from '@app/modules/live-session/services/player-movement.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Service responsible for handling combat logic between players
 */
@Injectable()
export class CombatService {
    private readonly logger = new Logger(CombatService.name);

    constructor(
        private readonly playerManager: PlayerManager,
        private readonly playerMovementService: PlayerMovementService,
    ) {}

    /**
     * Process a combat between two players - simplified version where attacker always wins
     * @param attacker The attacking player
     * @param defender The defending player
     * @param channelId The channel/room ID
     * @param allPlayers All players in the session (needed for position validation)
     * @returns The combat result with updated player states
     */
    processCombat(attacker: SessionParticipant, defender: SessionParticipant, channelId: string, allPlayers: SessionParticipant[]): CombatResult {
        this.logger.log(`Processing combat between ${attacker.id} (attacker) and ${defender.id} (defender)`);

        const updatedAttacker = { ...attacker };
        const updatedDefender = { ...defender };

        this.playerManager.updateAttributes(channelId, defender.id, { [Attribute.Health]: 0 });

        this.playerManager.incrementCombatsWon(channelId, attacker.id);

        const respawnResult = this.playerMovementService.handleCombatRespawn(channelId, defender.id, allPlayers);

        let newPosition: GridCoordinate;

        if (respawnResult.success && respawnResult.newPosition) {
            newPosition = respawnResult.newPosition;
        } else {
            newPosition = defender.spawnPoint;
            this.logger.warn(`Respawn handling failed for player ${defender.id}, using default spawn point`);
        }

        this.logger.log(`Combat result: ${attacker.id} won, ${defender.id} will respawn at ${JSON.stringify(newPosition)}`);

        updatedDefender.attributes[Attribute.Health] = 0;
        updatedAttacker.combatsWon += 1;
        if (respawnResult.success && respawnResult.newPosition) {
            updatedDefender.position = respawnResult.newPosition;
        }

        return {
            attacker: updatedAttacker,
            defender: updatedDefender,
            winnerId: updatedAttacker.id,
            newPosition,
        };
    }
}
