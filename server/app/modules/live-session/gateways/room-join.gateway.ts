import { Injectable, Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { countCompletedParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { BasicLobbyParticipant } from '@app/modules/live-session/models/participants';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { JoinRoomRequestDto, RoomFailureReason, RoomJoinedResponseDto, WaitingRoomEvent, WaitingRoomPlayerDto } from '@common/dto/room-event.dto';

/**
 * @interface GameLobby
 * @description Structure of a game lobby
 */
interface GameLobby {
    readonly channelId: string;
    readonly gameTemplateId: string;
    readonly hostId: string;
    readonly players: BasicLobbyParticipant[];
    readonly maxPlayers: number;
    readonly isInLiveMode?: boolean;
    readonly isLocked: boolean;
}

/**
 * @interface JoinRoomResult
 * @description Result of joining a room
 */
interface JoinRoomResult {
    readonly success: boolean;
    readonly response: RoomJoinedResponseDto;
    readonly errorMessage?: string;
}

/**
 * @interface RoomVerificationResult
 * @description Result of verifying a room exists and is joinable
 */
interface RoomVerificationResult {
    readonly success: boolean;
    readonly failureReason?: RoomFailureReason;
    readonly lobby?: GameLobby;
    readonly playerIds?: string;
}

/**
 * @interface PlayerAdditionResult
 * @description Result of adding a player to a room
 */
interface PlayerAdditionResult {
    readonly success: boolean;
    readonly failureReason?: RoomFailureReason;
    readonly lobby?: GameLobby;
    readonly players?: WaitingRoomPlayerDto[];
    readonly hostId?: string;
}

/**
 * @class RoomJoinGateway
 * @description Gateway responsible for handling room join operations
 */
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class RoomJoinGateway implements OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(RoomJoinGateway.name);

    constructor(
        private readonly dependencies: SessionDependencies,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly gatewayServices: GatewayServicesConfig,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.JoinRoom)
    handleJoinSession(@ConnectedSocket() client: Socket, @MessageBody() data: JoinRoomRequestDto): RoomJoinedResponseDto {
        try {
            const { roomId } = data;
            this.logger.log(`Join session request from ${client.id} for session ${roomId}`);

            const existingRoom = this.gatewayServices.clientRoomMapping.getClientRoom(client.id);
            if (existingRoom === roomId) {
                this.logger.log(`Client ${client.id} is already registered in room ${roomId}, returning existing join`);

                const lobby = this.dependencies.sessionRegistry.getSession(roomId) as GameLobby;
                if (!lobby) {
                    return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
                }

                const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(lobby.players);
                return {
                    isJoined: true,
                    hostId: lobby.hostId,
                    players: playerDtos,
                };
            }

            const joinResult = this.processJoinRoom(client, roomId);

            if (joinResult.success) {
                this.logger.log(`Client ${client.id} successfully joined room ${roomId}`);
            } else {
                this.logger.warn(`Client ${client.id} failed to join room ${roomId}: ${joinResult.response.reason}`);
            }

            return joinResult.response;
        } catch (error) {
            this.handleError('Error joining session', error);
            return { isJoined: false, reason: RoomFailureReason.ServerError };
        }
    }

    afterInit(): void {
        this.logger.log('Room Join Gateway initialized');
    }

    private processJoinRoom(client: Socket, roomId: string): JoinRoomResult {
        const verificationResult = this.verifyRoomExistsAndIsJoinable(roomId, client.id);
        if (!verificationResult.success) {
            return {
                success: false,
                response: {
                    isJoined: false,
                    reason: verificationResult.failureReason,
                },
            };
        }

        const lobby = verificationResult.lobby;

        const existingPlayerResult = this.checkExistingPlayer(client, roomId);
        if (existingPlayerResult.success) {
            return {
                success: true,
                response: existingPlayerResult.response,
            };
        }

        if (this.isRoomFull(lobby)) {
            return {
                success: false,
                response: { isJoined: false, reason: RoomFailureReason.RoomFull },
            };
        }

        const additionResult = this.addPlayerToRoom(client.id, roomId);
        if (!additionResult.success) {
            return {
                success: false,
                response: { isJoined: false, reason: additionResult.failureReason },
            };
        }

        this.addClientToRoom(client, roomId);
        this.broadcastRoomUpdates(roomId);

        return {
            success: true,
            response: {
                isJoined: true,
                hostId: additionResult.hostId,
                players: additionResult.players,
            },
        };
    }

    private verifyRoomExistsAndIsJoinable(roomId: string, clientId?: string): RoomVerificationResult {
        const lobby = this.dependencies.sessionRegistry.getSession(roomId) as GameLobby;

        if (!lobby) {
            this.logger.log(`Room ${roomId} not found during join request`);
            return {
                success: false,
                failureReason: RoomFailureReason.RoomNotFound,
            };
        }

        if (lobby.isLocked && clientId && clientId !== lobby.hostId) {
            this.logger.log(`Room ${roomId} is locked, rejecting join request for client ${clientId}`);
            return {
                success: false,
                failureReason: RoomFailureReason.RoomLocked,
            };
        }

        const playerIds = lobby.players.map((p) => p.id).join(', ');
        this.logger.log(`Room ${roomId} current state - players: ${lobby.players.length}/${lobby.maxPlayers}, player IDs: [${playerIds}]`);

        return {
            success: true,
            lobby,
            playerIds,
        };
    }

    private checkExistingPlayer(client: Socket, roomId: string): { success: boolean; response?: RoomJoinedResponseDto } {
        const lobby = this.dependencies.sessionRegistry.getSession(roomId) as GameLobby;
        if (!lobby) {
            return {
                success: false,
            };
        }

        const existingPlayer = lobby.players.find((p) => p.id === client.id);
        if (!existingPlayer) {
            return {
                success: false,
            };
        }

        this.logger.log(`Player ${client.id} is already in room ${roomId}`);

        const existingLobby = this.dependencies.sessionRegistry.getSession(roomId) as GameLobby;
        if (!existingLobby) {
            return {
                success: false,
            };
        }

        const existingPlayerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(existingLobby.players);

        this.addClientToRoom(client, roomId);

        return {
            success: true,
            response: {
                isJoined: true,
                hostId: existingLobby.hostId,
                players: existingPlayerDtos,
            },
        };
    }

    private isRoomFull(lobby: GameLobby): boolean {
        this.gatewayServices.playerCleanup.cleanupGhostPlayers(lobby, this.server, 'joinSession');

        const completedPlayersCount = countCompletedParticipants(lobby.players);
        if (completedPlayersCount >= lobby.maxPlayers) {
            this.logger.log(`Room ${lobby.channelId} is full. Completed players: ${completedPlayersCount}, Max players: ${lobby.maxPlayers}`);
            return true;
        }

        return false;
    }

    private addPlayerToRoom(clientId: string, roomId: string): PlayerAdditionResult {
        const participant: BasicLobbyParticipant = { id: clientId };
        this.logger.log(`Attempting to add player ${clientId} to room ${roomId}`);

        const added = this.waitingRoomService.addPlayer(roomId, participant);
        if (!added) {
            this.logger.log(`Failed to add player ${clientId} to room ${roomId}`);
            return {
                success: false,
                failureReason: RoomFailureReason.RoomNotFound,
            };
        }

        this.logger.log(`Successfully added player ${clientId} to room ${roomId}`);

        const currentLobby = this.dependencies.sessionRegistry.getSession(roomId) as GameLobby;
        if (!currentLobby) {
            this.logger.log(`Failed to get current lobby after adding player ${clientId}`);
            return {
                success: false,
                failureReason: RoomFailureReason.RoomNotFound,
            };
        }

        this.logUpdatedRoomState(currentLobby);

        const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(currentLobby.players);

        return {
            success: true,
            lobby: currentLobby,
            players: playerDtos,
            hostId: currentLobby.hostId,
        };
    }

    private logUpdatedRoomState(lobby: GameLobby): void {
        const updatedPlayerIds = lobby.players.map((p) => p.id).join(', ');
        this.logger.log(
            `Room ${lobby.channelId} updated state - players: ${lobby.players.length}/${lobby.maxPlayers}, ` + `player IDs: [${updatedPlayerIds}]`,
        );
    }

    private broadcastRoomUpdates(roomId: string): void {
        const currentLobby = this.dependencies.sessionRegistry.getSession(roomId) as GameLobby;
        if (!currentLobby) return;

        const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(currentLobby.players);

        this.broadcastPlayersChanged(roomId, playerDtos);

        this.gatewayServices.lobbyBroadcast.broadcastAvailableCharacters(this.server, roomId);

        this.logger.log(`Player updates broadcast to room ${roomId}`);
    }

    private broadcastPlayersChanged(roomId: string, playerDtos: WaitingRoomPlayerDto[]): void {
        this.server.to(roomId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId,
            participants: this.gatewayServices.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos),
        });
    }

    private addClientToRoom(client: Socket, roomId: string): void {
        client.join(roomId);
        this.gatewayServices.clientRoomMapping.registerClientRoomMapping(client.id, roomId);
        this.logger.log(`Client ${client.id} joined room ${roomId}`);
    }

    private handleError(message: string, error: unknown): void {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`${message}: ${errorMessage}`);

        if (error instanceof Error && error.stack) {
            this.logger.error(error.stack);
        } else {
            this.logger.error('No stack trace available');
        }
    }
}
