import { Injectable } from '@angular/core';
import { Position } from '@app/interfaces/game.interface';
import { Player } from '@app/interfaces/player.interface';
import { PlayerPositionEventDto } from '@common/dto/live-session/events/player.event.dto';
import { SessionParticipantDto } from '@common/dto/live-session/responses/game-init.response.dto';

@Injectable({
    providedIn: 'root',
})
export class PlayerMapper {
    mapParticipantToPlayer(participant: SessionParticipantDto): Player {
        return {
            id: participant.id,
            name: participant.name,
            avatar: participant.avatar,
            spawnPoint: this.mapGridCoordinateToPosition(participant.spawnPoint),
            attributeModifier: participant.attributeModifier,
            attributes: participant.attributes,
            maxAttributes: participant.maxAttributes,
            combatsWon: participant.combatsWon,
            hasAbandoned: participant.hasAbandoned,
            position: this.mapGridCoordinateToPosition(participant.spawnPoint),
        };
    }

    mapPositionEventToPosition(event: PlayerPositionEventDto): Position {
        return this.mapGridCoordinateToPosition(event.positionUpdate);
    }

    private mapGridCoordinateToPosition(coord: { row: number; col: number }): Position {
        return {
            row: coord.row,
            col: coord.col,
        };
    }
}
