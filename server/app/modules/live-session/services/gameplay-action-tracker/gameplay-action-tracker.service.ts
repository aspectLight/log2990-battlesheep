import {
    GameplayActionPerformedEvent,
    GameSessionInitializedEvent,
    PlayerPositionUpdatedEvent,
} from '@app/modules/live-session/events/event-payloads';
import { GameplayActionEventType, GameStateEventType, PlayerEventType } from '@app/modules/live-session/events/event-types';
import { AvailableAction } from '@app/modules/live-session/interfaces/gameplay-action.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { DoorActionService } from '@app/modules/live-session/services/door-action/door-action.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { Injectable, OnModuleDestroy } from '@nestjs/common';

@Injectable()
export class GameplayActionTrackerService implements OnModuleDestroy {
    private readonly subscriberId = 'gameplay-action-tracker-service';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly doorActionService: DoorActionService,
    ) {
        this.subscribeToEvents();
    }

    onModuleDestroy(): void {
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    playerHasAvailableActions(channelId: string, playerId: string): boolean {
        const actions = this.getAvailableActionsForPlayer(channelId, playerId);
        return actions.length > 0;
    }

    getAvailableActionsForPlayer(channelId: string, playerId: string): AvailableAction[] {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return [];

        const player = session.participants.find((p) => p.id === playerId && !p.hasAbandoned);
        if (!player) return [];

        return this.calculateAvailableActions(channelId, player, session.participants);
    }

    private async handlePlayerPositionUpdated(event: PlayerPositionUpdatedEvent): Promise<void> {
        await this.processActionsForAllPlayers(event.channelId);
    }

    private async handleGameSessionInitialized(event: GameSessionInitializedEvent): Promise<void> {
        await this.processActionsForAllPlayers(event.channelId);
    }

    private async handleActionPerformed(event: GameplayActionPerformedEvent): Promise<void> {
        await this.processActionsForAllPlayers(event.channelId);
    }

    private async processActionsForAllPlayers(channelId: string): Promise<void> {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        const activePlayers = session.participants.filter((p) => !p.hasAbandoned);

        for (const player of activePlayers) {
            await this.processActionsForPlayer(channelId, player.id);
        }
    }

    private async processActionsForPlayer(channelId: string, playerId: string): Promise<void> {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        const player = session.participants.find((p) => p.id === playerId && !p.hasAbandoned);
        if (!player) return;

        const availableActions = this.calculateAvailableActions(channelId, player, session.participants);
        this.emitAvailableActions(channelId, playerId, availableActions);
    }

    private subscribeToEvents(): void {
        this.eventBus.on(PlayerEventType.PositionUpdated, this.handlePlayerPositionUpdated.bind(this), this.subscriberId);
        this.eventBus.on(GameStateEventType.GameSessionInitialized, this.handleGameSessionInitialized.bind(this), this.subscriberId);
        this.eventBus.on(GameplayActionEventType.ActionPerformed, this.handleActionPerformed.bind(this), this.subscriberId);
    }

    private calculateAvailableActions(channelId: string, player: SessionParticipant, allPlayers: SessionParticipant[]): AvailableAction[] {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return [];

        const adjacentPositions = this.getAdjacentPositions(player.position);
        const attackActions = this.getAttackActions(adjacentPositions, player, allPlayers);
        const doorActions = this.doorActionService.getDoorActions(adjacentPositions, session.worldMap.terrain, allPlayers);

        return [...attackActions, ...doorActions];
    }

    private getAdjacentPositions(position: GridCoordinate): GridCoordinate[] {
        const { row, col } = position;
        const adjacentPositions: GridCoordinate[] = [];

        for (let r = -1; r <= 1; r++) {
            for (let c = -1; c <= 1; c++) {
                if (r === 0 && c === 0) continue;
                adjacentPositions.push({ row: row + r, col: col + c });
            }
        }

        return adjacentPositions;
    }

    private getAttackActions(
        adjacentPositions: GridCoordinate[],
        currentPlayer: SessionParticipant,
        allPlayers: SessionParticipant[],
    ): AvailableAction[] {
        const activePlayers = allPlayers.filter((p) => p.id !== currentPlayer.id && !p.hasAbandoned);

        return activePlayers
            .filter((player) => this.isPositionAdjacent(player.position, adjacentPositions))
            .map((player) => ({
                type: GameplayActionType.AttackPlayer,
                targetPosition: player.position,
            }));
    }

    private isPositionAdjacent(position: GridCoordinate, adjacentPositions: GridCoordinate[]): boolean {
        return adjacentPositions.some((pos) => pos.row === position.row && pos.col === position.col);
    }

    private emitAvailableActions(channelId: string, playerId: string, actions: AvailableAction[]): void {
        this.eventBus.emit(GameplayActionEventType.AvailableActionsUpdated, {
            channelId,
            playerId,
            actions,
        });
    }
}
