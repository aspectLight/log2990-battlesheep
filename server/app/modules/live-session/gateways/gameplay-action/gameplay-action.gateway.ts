import { Inject, Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { GameplayActionsAvailableEvent } from '@app/modules/live-session/events/event-payloads';
import { BoardChangeOperation, GameplayActionEventType, PlayerEventType, WorldGridEventType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { ClientRoomMappingService } from '@app/modules/live-session/services/client-room-mapping/client-room-mapping.service';
import { CombatLifecycleService } from '@app/modules/live-session/services/combat-lifecycle/combat-lifecycle.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { GameplayActionTrackerService } from '@app/modules/live-session/services/gameplay-action-tracker/gameplay-action-tracker.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { safeAsync, tryCatchSync } from '@app/modules/live-session/utils/async-utils';

import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { CombatSocketEvent } from '@common/dtos/combat-event.dto';
import { GameplayActionSocketEvent, GameplayActionType, PerformActionRequestDto, RequestAvailableActionsDto } from '@common/dtos/gameplay-action.dto';
import { PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { DoorState, TileType } from '@common/enums/tile.enum';

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class GameplayActionGateway implements OnModuleInit, OnModuleDestroy {
    @Inject(CombatOrchestratorService)
    private readonly combatOrchestrator: CombatOrchestratorService;

    @Inject(ClientRoomMappingService)
    private readonly clientRoomMapping: ClientRoomMappingService;

    @Inject(EventBusService)
    private readonly eventBus: EventBusService;

    @Inject(LiveSessionOrchestrator)
    private readonly sessionOrchestrator: LiveSessionOrchestrator;

    @Inject(PlayerManager)
    private readonly playerManager: PlayerManager;

    @Inject(CombatLifecycleService)
    private readonly combatLifecycleService: CombatLifecycleService;

    @Inject(GameplayActionTrackerService)
    private readonly gameplayActionTracker: GameplayActionTrackerService;

    @WebSocketServer() private readonly server: Server;
    private readonly subscriberId = 'gameplay-action-gateway';

    @SubscribeMessage(GameplayActionSocketEvent.PerformAction)
    async handlePerformAction(@ConnectedSocket() client: Socket, @MessageBody() data: PerformActionRequestDto): Promise<void> {
        await safeAsync(async () => this.processAction(client.id, data));
    }

    @SubscribeMessage(GameplayActionSocketEvent.RequestAvailableActions)
    async handleRequestAvailableActions(@ConnectedSocket() client: Socket, @MessageBody() data: RequestAvailableActionsDto): Promise<void> {
        await safeAsync(async () => this.sendAvailableActionsToClient(client.id, data.channelId));
    }

    onModuleInit(): void {
        this.subscribeToEvents();
    }

    onModuleDestroy(): void {
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private async processAction(playerId: string, data: PerformActionRequestDto): Promise<void> {
        const { targetPosition, actionType, channelId } = data;
        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) return;

        const newActionsPerRound = player.actionsPerRound - 1;
        this.playerManager.decrementActionsPerRound(channelId, playerId);
        this.emitActionsPerRoundChanged(channelId, playerId, newActionsPerRound);

        if (actionType === GameplayActionType.ToggleDoor) {
            this.handleToggleDoor(channelId, targetPosition);
        } else if (actionType === GameplayActionType.AttackPlayer) {
            this.handleAttackPlayer(channelId, playerId, targetPosition);
        }

        await this.updateAvailableActions(channelId);
    }

    private async updateAvailableActions(channelId: string): Promise<void> {
        this.eventBus.emit(GameplayActionEventType.ActionPerformed, {
            channelId,
        });
    }

    private emitActionsPerRoundChanged(channelId: string, playerId: string, newValue: number): void {
        this.eventBus.emit(PlayerEventType.ActionsPerRoundChanged, {
            channelId,
            playerId,
            newValue,
        });

        const socketId = this.clientRoomMapping.getClientSocketId(playerId);
        if (socketId) {
            this.server.to(socketId).emit(PlayerSocketEvent.ActionsPerRoundChanged, {
                channelId,
                playerId,
                newValue,
            });
        }
    }

    private handleToggleDoor(channelId: string, position: GridCoordinate): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        const { row, col } = position;
        const tile = session.worldMap.terrain[row]?.[col];
        if (!tile || tile.type !== TileType.Door) return;

        tile.doorState = tile.doorState === DoorState.Open ? DoorState.Closed : DoorState.Open;

        this.eventBus.emit(WorldGridEventType.BoardChanged, {
            channelId,
            operationType: BoardChangeOperation.Changed,
            targetElement: {
                position: { row, col },
                tileType: TileType.Door,
                doorState: tile.doorState,
            },
            playerId: session.state.currentTurnPlayerId,
        });
    }

    private handleAttackPlayer(channelId: string, attackerId: string, targetPosition: GridCoordinate): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        const defender = this.findDefenderAtPosition(session, attackerId, targetPosition);
        if (!defender) return;

        this.initializeCombatAndNotifyClients(channelId, attackerId, defender);
    }

    private findDefenderAtPosition(session: LiveSession, attackerId: string, targetPosition: GridCoordinate): SessionParticipant | null {
        return (
            session.participants.find((participant) => {
                const isAtTargetPosition = participant.position.row === targetPosition.row && participant.position.col === targetPosition.col;
                const isNotAttacker = participant.id !== attackerId;
                const isActiveParticipant = !participant.hasAbandoned;

                return isAtTargetPosition && isNotAttacker && isActiveParticipant;
            }) ?? null
        );
    }

    private initializeCombatAndNotifyClients(channelId: string, attackerId: string, defender: SessionParticipant): void {
        const result = tryCatchSync(() => this.combatLifecycleService.initializeCombat(attackerId, defender.id, channelId));

        if (result.error || !result.data) return;

        const combatState = result.data;

        const combatRoomId = this.combatOrchestrator.generateCombatKey(channelId, attackerId, defender.id);

        const attackerSocketId = this.clientRoomMapping.getClientSocketId(attackerId);
        const defenderSocketId = this.clientRoomMapping.getClientSocketId(defender.id);

        if (attackerSocketId || defenderSocketId) {
            this.server.sockets.sockets.get(attackerSocketId)?.join(combatRoomId);
            this.server.sockets.sockets.get(defenderSocketId)?.join(combatRoomId);
        }

        this.server.to(channelId).emit(CombatSocketEvent.Initialized, {
            channelId: combatState.channelId,
            attackerId: combatState.attackerId,
            defenderId: combatState.defenderId,
            currentAttackerId: combatState.combatTurn.currentAttackerId,
            turnTimeRemaining: combatState.combatTurn.turnTimeRemaining,
            turnDuration: combatState.combatTurn.turnDuration ?? 0,
            evasionAttemptsLeft: combatState.evasionAttemptsLeft,
        });
    }

    private subscribeToEvents(): void {
        this.eventBus.on(GameplayActionEventType.AvailableActionsUpdated, this.handleAvailableActionsUpdated.bind(this), this.subscriberId);
    }

    private handleAvailableActionsUpdated(event: GameplayActionsAvailableEvent): void {
        const { channelId, playerId, actions } = event;
        const socketId = this.clientRoomMapping.getClientSocketId(playerId);
        if (socketId) {
            this.server.to(socketId).emit(GameplayActionSocketEvent.AvailableActionsUpdated, {
                actions,
                channelId,
            });
        }
    }

    private async sendAvailableActionsToClient(playerId: string, channelId: string): Promise<void> {
        const actions = this.gameplayActionTracker.getAvailableActionsForPlayer(channelId, playerId);

        const socketId = this.clientRoomMapping.getClientSocketId(playerId);
        if (socketId) {
            this.server.to(socketId).emit(GameplayActionSocketEvent.AvailableActionsUpdated, {
                actions,
                channelId,
            });
        }
    }
}
