import { MAX_RANDOM_POSITION_ATTEMPTS, RESPAWN_DELAY_MS } from '@app/modules/live-session/constants/player-respawn.constants';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class PlayerRespawnService {
    constructor(
        @Inject(PlayerManager) private readonly playerManager: PlayerManager,
        @Inject(LiveSessionOrchestrator) private readonly sessionOrchestrator: LiveSessionOrchestrator,
        @Inject(EventBusService) private readonly eventBus: EventBusService,
    ) {}

    respawnPlayer(channelId: string, playerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        const respawnPosition = this.determineRespawnLocation(session, playerId);
        if (!respawnPosition) return;

        setTimeout(() => {
            this.playerManager.updatePosition(channelId, playerId, respawnPosition);
            this.emitPositionUpdateEvent(channelId, playerId, respawnPosition);
        }, RESPAWN_DELAY_MS);
    }

    private emitPositionUpdateEvent(channelId: string, playerId: string, position: GridCoordinate): void {
        const positionEvent = {
            type: PlayerEventType.PositionUpdated,
            channelId,
            playerId,
            positionUpdate: position,
            updateType: PositionUpdateType.CombatRespawn,
        };
        this.eventBus.emit(PlayerEventType.PositionUpdated, positionEvent);
    }

    private determineRespawnLocation(session: LiveSession, playerId: string): GridCoordinate | null {
        const participant = session.participants.find((p) => p.id === playerId);
        if (participant?.spawnPoint) {
            return participant.spawnPoint;
        }

        return this.findRandomWalkablePosition(session);
    }

    private findRandomWalkablePosition(session: LiveSession): GridCoordinate | null {
        if (!session.worldMap?.terrain) return null;

        const terrain = session.worldMap.terrain;
        const rows = terrain.length;
        const cols = terrain[0].length;

        for (let i = 0; i < MAX_RANDOM_POSITION_ATTEMPTS; i++) {
            const row = Math.floor(Math.random() * rows);
            const col = Math.floor(Math.random() * cols);

            const tile = terrain[row][col];
            if (!tile) continue;

            if (tile.type === TileType.Wall) {
                continue;
            }

            if (tile.type === TileType.Door && tile.doorState === DoorState.Closed) {
                continue;
            }

            return { row, col };
        }

        const anyPlayer = session.participants[0];
        if (anyPlayer?.spawnPoint) {
            return anyPlayer.spawnPoint;
        }

        return {
            row: Math.floor(rows / 2),
            col: Math.floor(cols / 2),
        };
    }
}
