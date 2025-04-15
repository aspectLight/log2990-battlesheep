import { Injectable } from '@angular/core';
import { GridCoordinate, Position } from '@app/interfaces/core/coordinate.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { SessionParticipantDto } from '@common/dtos/game-event.dto';
import { PlayerPositionEventDto } from '@common/dtos/player-event.dto';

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
            actionsPerRound: participant.actionsPerRound,
            inventory: participant.inventory || [],
        };
    }

    mapPositionEventToPosition(event: PlayerPositionEventDto): Position {
        return this.mapGridCoordinateToPosition(event.positionUpdate);
    }

    private mapGridCoordinateToPosition(coord: GridCoordinate): Position {
        return {
            row: coord.row,
            col: coord.col,
        };
    }
}
