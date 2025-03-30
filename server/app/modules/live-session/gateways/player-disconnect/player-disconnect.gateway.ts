import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { AbandonmentAttributes } from '@app/modules/live-session/interfaces/player-abandonment.interface';
import { ClientMapping, JoinRoomData } from '@app/modules/live-session/interfaces/player-disconnect.interface';
import { CombatLifecycleService } from '@app/modules/live-session/services/combat/combat-lifecycle.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat/combat-orchestrator.service';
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
        @Inject(CombatOrchestratorService) private readonly combatOrchestrator: CombatOrchestratorService,
        @Inject(CombatLifecycleService) private readonly combatLifecycleService: CombatLifecycleService,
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

        const playerId = this.socketPlayerMap.get(client.id);
        if (!playerId) return;

        const channelId = this.playerRoomMap.get(playerId);
        if (!channelId) return;

        this.logger.log(`Client ${client.id} disconnected. Handling potential player abandonment.`);

        this.handleCombatAbandonment({ socketId: client.id, playerId, channelId });
    }

    private setupEventListeners(): void {
        const sub = this.eventBus.on(PlayerAbandonmentType.PlayerAbandoned, this.handlePlayerAbandonedEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(sub);
    }

    private setupClientRoomHandlers(client: Socket): void {
        client.on('joinRoom', (data: JoinRoomData) => this.handleJoinRoom(client, data));
    }

    private handleJoinRoom(client: Socket, data: JoinRoomData): void {
        this.registerClientMappings({ socketId: client.id, ...data });
        client.join(data.channelId);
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
        if (!channelId) return;

        this.playerAbandonmentService.handlePlayerAbandonment(channelId, playerId);
        this.cleanupPlayerMappings(client.id, playerId);
    }

    private handleCombatAbandonment(mapping: ClientMapping): void {
        const { channelId, playerId } = mapping;

        const combat = this.combatOrchestrator.getPlayerCombat(channelId, playerId);
        if (!combat) return;

        const { attackerId, defenderId } = combat;

        this.logger.log(`Player ${playerId} disconnected during combat. Handling combat abandonment.`);

        this.combatLifecycleService.handlePlayerAbandonment(channelId, attackerId, defenderId, playerId);
    }

    private handlePlayerAbandonedEvent(event: { playerId: string; channelId: string }): void {
        const abandonmentContext = this.getAbandonmentContext(event);
        if (abandonmentContext) {
            this.broadcastAbandonmentUpdate(abandonmentContext);
        }
    }

    private getAbandonmentContext(event: { playerId: string; channelId: string }): AbandonmentAttributes | null {
        const player = this.playerAbandonmentService.getAbandonedPlayer(event.channelId, event.playerId);
        if (!player) return null;

        return {
            channelId: event.channelId,
            playerId: event.playerId,
            attributes: player.attributes,
            hasAbandoned: player.hasAbandoned,
        };
    }

    private broadcastAbandonmentUpdate(attributes: AbandonmentAttributes): void {
        const dto: PlayerAbandonmentEventDto = {
            playerId: attributes.playerId,
            channelId: attributes.channelId,
            attributes: attributes.attributes,
            hasAbandoned: attributes.hasAbandoned,
        };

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
