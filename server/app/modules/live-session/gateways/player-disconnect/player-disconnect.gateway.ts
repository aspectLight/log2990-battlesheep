import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { PlayerAbandonmentParams } from '@app/modules/live-session/interfaces/combat.interfaces';
import { EventSubscription } from '@app/modules/live-session/interfaces/events.interfaces';
import { AbandonmentPlayer, ClientMapping, JoinRoomData, SessionParticipant } from '@app/modules/live-session/interfaces/player.interfaces';
import { CombatLifecycleService } from '@app/modules/live-session/services/combat-lifecycle/combat-lifecycle.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment/player-abandonment.service';
import { PlayerAbandonmentEventDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';

@Injectable()
@WebSocketGateway({ cors: true })
@UsePipes(new ValidationPipe())
export class PlayerDisconnectGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly playerRoomMap = new Map<string, string>();
    private readonly socketPlayerMap = new Map<string, string>();
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'player-disconnect-gateway';
    private readonly logger = new Logger(PlayerDisconnectGateway.name);
    constructor(
        private readonly playerAbandonmentService: PlayerAbandonmentService,
        private readonly eventBus: EventBusService,
        private readonly combatOrchestrator: CombatOrchestratorService,
        private readonly combatLifecycleService: CombatLifecycleService,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    handleConnection(client: Socket): void {
        this.setupClientRoomHandlers(client);
    }

    handleDisconnect(client: Socket): void {
        this.processClientDisconnect(client);
    }

    private setupEventListeners(): void {
        const sub = this.eventBus.on(PlayerAbandonmentType.PlayerAbandoned, this.handlePlayerAbandonedEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(sub);
    }

    private setupClientRoomHandlers(client: Socket): void {
        client.on('joinRoom', (data: JoinRoomData) => this.handleJoinRoom(client, data));
    }

    private handleJoinRoom(client: Socket, data: JoinRoomData): void {
        if (data.playerId && data.channelId) {
            this.registerClientMappings({ socketId: client.id, ...data });
            client.join(data.channelId);
        }
    }

    private registerClientMappings(mapping: ClientMapping): void {
        const { socketId, playerId, channelId } = mapping;
        this.socketPlayerMap.set(socketId, playerId);
        this.playerRoomMap.set(playerId, channelId);
    }

    private processClientDisconnect(client: Socket): void {
        const playerId = this.socketPlayerMap.get(client.id);
        if (!playerId) {
            return;
        }
        const channelId = this.playerRoomMap.get(playerId);
        if (!channelId) {
            return;
        }
        this.playerAbandonmentService.handlePlayerAbandonment(channelId, playerId);
        this.cleanupPlayerMappings(client.id, playerId);
    }

    private handlePlayerAbandonedEvent(event: SessionParticipant): void {
        const { channelId, playerId } = event;
        const combat = this.combatOrchestrator.getPlayerCombat(channelId, playerId);

        if (combat) {
            const abandonmentParams: PlayerAbandonmentParams = {
                channelId,
                attackerId: combat.attackerId,
                defenderId: combat.defenderId,
                abandoningPlayerId: playerId,
            };
            this.handleCombatAbandonment(abandonmentParams);
        }

        const abandonmentContext = this.getAbandonmentContext(event);
        if (abandonmentContext) {
            this.broadcastAbandonmentUpdate(abandonmentContext);
        }
    }

    private handleCombatAbandonment(params: PlayerAbandonmentParams): void {
        const { channelId, attackerId, defenderId, abandoningPlayerId } = params;
        this.combatLifecycleService.handlePlayerAbandonment(channelId, attackerId, defenderId, abandoningPlayerId);
    }

    private getAbandonmentContext(event: SessionParticipant): AbandonmentPlayer | null {
        const player = this.playerAbandonmentService.getAbandonedPlayer(event.channelId, event.playerId);
        if (!player) {
            return null;
        }

        const abandonmentContext: AbandonmentPlayer = {
            channelId: event.channelId,
            playerId: event.playerId,
            hasAbandoned: player.hasAbandoned,
        };

        return player ? abandonmentContext : null;
    }

    private broadcastAbandonmentUpdate(attributes: AbandonmentPlayer): void {
        const dto: PlayerAbandonmentEventDto = {
            playerId: attributes.playerId,
            channelId: attributes.channelId,
            hasAbandoned: attributes.hasAbandoned,
        };
        this.logger.log(`Broadcasting abandonment attributes to channel ${attributes.channelId}`);
        this.server.to(attributes.channelId).emit(PlayerSocketEvent.AbandonmentUpdated, dto);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private cleanupPlayerMappings(socketId: string, playerId: string): void {
        this.socketPlayerMap.delete(socketId);
        this.playerRoomMap.delete(playerId);
    }
}
