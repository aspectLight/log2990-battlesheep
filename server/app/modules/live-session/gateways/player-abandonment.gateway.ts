import { PlayerAbandonmentEventDto } from '@app/modules/live-session/dto/events/player.event.dto';
import { PlayerSocketEvent } from '@app/modules/live-session/dto/player.event-type';
import { PlayerAbandonmentRequestDto } from '@app/modules/live-session/dto/requests/player-action.request.dto';
import { PlayerAbandonmentType } from '@app/modules/live-session/events/types/player.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import {
    ConnectedSocket,
    MessageBody,
    OnGatewayConnection,
    OnGatewayDisconnect,
    OnGatewayInit,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerAbandonmentGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerAbandonmentGateway.name);

    private readonly playerRoomMap = new Map<string, string>();
    private readonly socketPlayerMap = new Map<string, string>();

    constructor(
        private readonly playerAbandonmentService: PlayerAbandonmentService,
        private readonly eventBus: EventBusService,
    ) {}

    /**
     * Handle a player abandoning the game
     */
    @SubscribeMessage(PlayerSocketEvent.Abandon)
    handlePlayerAbandon(@ConnectedSocket() client: Socket, @MessageBody() abandonmentRequest: PlayerAbandonmentRequestDto): boolean {
        this.logger.log(`Received abandon request for player: ${abandonmentRequest.playerId} in channel: ${abandonmentRequest.channelId}`);

        const { playerId, channelId } = abandonmentRequest;

        try {
            if (!channelId) {
                this.logger.warn(`Missing channel ID for abandonment request from player ${playerId}`);
                return false;
            }

            this.logger.log(`Processing abandonment for player ${playerId} in channel ${channelId}`);
            return this.processAbandonment(client, playerId, channelId);
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error processing abandonment: ${errorMessage}`, error instanceof Error ? error.stack : '');
            return false;
        }
    }

    onModuleInit(): void {
        this.eventBus.on(PlayerAbandonmentType.PlayerAbandoned, (event) => {
            this.logger.log(`Received player abandoned event for player ${event.playerId} in channel ${event.channelId}`);
            const player = this.playerAbandonmentService.getAbandonedPlayer(event.channelId, event.playerId);
            if (player) {
                this.broadcastAbandonmentAttributes(event.channelId, event.playerId, player.attributes, player.hasAbandoned);
            }
        });
    }

    afterInit(): void {
        this.logger.log('Player Abandonment Gateway initialized');
    }

    /**
     * Handles new client connections
     */
    handleConnection(client: Socket): void {
        this.logger.log(`Client ${client.id} connected to player abandonment gateway`);

        client.on('joinRoom', (roomData: { channelId: string; playerId: string }) => {
            const { channelId, playerId } = roomData;

            this.socketPlayerMap.set(client.id, playerId);
            this.playerRoomMap.set(playerId, channelId);

            this.logger.log(`Registered mappings: Socket ${client.id} -> Player ${playerId} -> Channel ${channelId}`);

            client.join(channelId);
        });
    }

    /**
     * Handles client disconnections
     * Automatically marks players as abandoned when they disconnect unexpectedly
     */
    handleDisconnect(client: Socket): void {
        this.logger.log(`Client ${client.id} disconnected from player abandonment gateway`);

        try {
            const playerId = this.socketPlayerMap.get(client.id);

            if (!playerId) {
                this.logger.warn(`No player ID found for disconnected socket ${client.id}`);
                return;
            }

            const channelId = this.playerRoomMap.get(playerId);

            if (!channelId) {
                this.logger.warn(`No channel found for player ${playerId} (socket ${client.id})`);
                return;
            }

            this.logger.log(`Found mappings: Socket ${client.id} -> Player ${playerId} -> Channel ${channelId}`);

            const success = this.playerAbandonmentService.handlePlayerAbandonment(channelId, playerId);

            if (success) {
                this.logger.log(`Successfully processed disconnection as abandonment for player ${playerId} in channel ${channelId}`);

                this.socketPlayerMap.delete(client.id);
                this.playerRoomMap.delete(playerId);
            } else {
                this.logger.warn(`Failed to process disconnection as abandonment for player ${playerId} in channel ${channelId}`);
            }
        } catch (error) {
            this.logger.error(`Error during disconnect handling: ${error}`);
        }
    }

    /**
     * Process player abandonment after validation
     */
    private processAbandonment(client: Socket, playerId: string, channelId: string): boolean {
        const success = this.playerAbandonmentService.handlePlayerAbandonment(channelId, playerId);

        if (!success) {
            this.logger.warn(`Failed to abandon player ${playerId} in channel ${channelId}`);
            return false;
        }

        this.cleanupPlayerMappings(playerId);
        client.leave(channelId);

        return true;
    }

    /**
     * Find the channel a player belongs to
     */
    private findPlayerChannel(playerId: string, client: Socket): string | undefined {
        let channelId = this.playerRoomMap.get(playerId);

        if (!channelId) {
            channelId = this.findChannelFromSocketRooms(client);
        }

        if (!channelId) {
            this.logger.warn(`Cannot abandon player ${playerId}: Not in any game room`);
        }

        return channelId;
    }

    /**
     * Find a channel ID from socket rooms
     */
    private findChannelFromSocketRooms(client: Socket): string | undefined {
        for (const room of client.rooms.values()) {
            if (room !== client.id) {
                return room;
            }
        }
        return undefined;
    }

    /**
     * Clean up player mappings
     */
    private cleanupPlayerMappings(playerId: string): void {
        for (const [socketId, mappedPlayerId] of this.socketPlayerMap.entries()) {
            if (mappedPlayerId === playerId) {
                this.socketPlayerMap.delete(socketId);
            }
        }
        this.playerRoomMap.delete(playerId);
    }

    /**
     * Broadcasts attributes update to all clients in the channel when a player abandons
     */
    private broadcastAbandonmentAttributes(channelId: string, playerId: string, attributes: Record<Attribute, number>, hasAbandoned: boolean): void {
        const eventPayload: PlayerAbandonmentEventDto = {
            playerId,
            channelId,
            attributes,
            hasAbandoned,
        };

        this.server.to(channelId).emit(PlayerSocketEvent.AbandonmentUpdated, eventPayload);
        this.logger.log(`Broadcast abandonment attributes for player ${playerId} in channel ${channelId}`);
    }
}
