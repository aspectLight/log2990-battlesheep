import { GameStateService } from '@app/services/game/game-state.service';
import { GAME_ACTION_EVENTS, GAME_STATE_EVENTS, GameAvailablePositionsResult } from '@common/dto/events/game-state-events';
import { WaitingRoomPlayerDto } from '@common/dto/events/waiting-room-events';
import { Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class GameStateGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(GameStateGateway.name);

    constructor(private readonly gameStateService: GameStateService) {}

    @SubscribeMessage(GAME_ACTION_EVENTS.startGame)
    async startGame(socket: Socket, data: { roomId: string; players: WaitingRoomPlayerDto[] }): Promise<boolean> {
        try {
            const { roomId, players } = data;
            this.logger.log(`Starting game for room ${roomId} with ${players.length} players`);

            // Create game state from session, passing the players directly
            const gameState = await this.gameStateService.createGameFromSession(roomId, players);

            if (!gameState) {
                this.logger.warn(`Failed to create game for room ${roomId}`);
                return false;
            }

            // Join all players to the game room
            this.logger.log(`Adding ${players.length} players to game room: ${roomId}`);
            for (const player of players) {
                this.logger.debug(`Adding player ${player.id} (${player.name}) to game: ${roomId}`);
                const playerSocket = this.server.sockets.sockets.get(player.id);
                if (playerSocket) {
                    playerSocket.join(`game:${roomId}`);
                } else {
                    this.logger.warn(`Player socket not found for ${player.id} (${player.name})`);
                }
            }

            this.logger.log(`Broadcasting initial game state for room ${roomId}`);
            this.broadcastGameInfo(roomId);
            this.broadcastGamePlayers(roomId);
            this.broadcastCurrentPlayer(roomId);
            this.broadcastActivePlayerCount(roomId);
            this.broadcastTurnTimer(roomId);

            return true;
        } catch (error: unknown) {
            const errorRoomId = data?.roomId || 'unknown';
            this.handleError('Error starting game', errorRoomId, error);
            return false;
        }
    }

    // @SubscribeMessage(GAME_STATE_EVENTS.info)
    // getGameInfo(socket: Socket, roomId: string): GameInfoResult {
    //     try {
    //         return this.gameStateService.getGameInfo(roomId);
    //     } catch (error: unknown) {
    //         this.handleError('Error getting game info', roomId, error);
    //         throw error;
    //     }
    // }

    // @SubscribeMessage(GAME_STATE_EVENTS.players)
    // getGamePlayers(socket: Socket, roomId: string): GamePlayersResult {
    //     try {
    //         return this.gameStateService.getGamePlayers(roomId);
    //     } catch (error: unknown) {
    //         this.handleError('Error getting game players', roomId, error);
    //         throw error;
    //     }
    // }

    // @SubscribeMessage(GAME_STATE_EVENTS.currentPlayer)
    // getCurrentPlayer(socket: Socket, roomId: string): GameCurrentPlayerResult {
    //     try {
    //         return this.gameStateService.getCurrentPlayer(roomId);
    //     } catch (error: unknown) {
    //         this.handleError('Error getting current player', roomId, error);
    //         throw error;
    //     }
    // }

    // @SubscribeMessage(GAME_STATE_EVENTS.turnTimer)
    // getTurnTimer(socket: Socket, roomId: string): GameTurnTimerResult {
    //     try {
    //         return this.gameStateService.getTurnTimer(roomId);
    //     } catch (error: unknown) {
    //         this.handleError('Error getting turn timer', roomId, error);
    //         throw error;
    //     }
    // }

    // @SubscribeMessage(GAME_STATE_EVENTS.activePlayerCount)
    // getActivePlayerCount(socket: Socket, roomId: string): GameActivePlayerCountResult {
    //     try {
    //         const count = this.gameStateService.getActivePlayerCount(roomId);
    //         return { count };
    //     } catch (error: unknown) {
    //         this.handleError('Error getting active player count', roomId, error);
    //         throw error;
    //     }
    // }

    afterInit() {
        this.logger.log('Game State Gateway initialized');
    }

    handleConnection(socket: Socket) {
        this.logger.log(`Client connected to game state gateway: ${socket.id}`);
    }

    handleDisconnect(socket: Socket) {
        this.logger.log(`Client disconnected from game state gateway: ${socket.id}`);
    }

    broadcastGameInfo(roomId: string): void {
        try {
            const gameInfo = this.gameStateService.getGameInfo(roomId);
            this.server.to(`game:${roomId}`).emit(GAME_STATE_EVENTS.info, gameInfo);
        } catch (error: unknown) {
            this.handleError('Error broadcasting game info', roomId, error);
        }
    }

    broadcastGamePlayers(roomId: string): void {
        try {
            const players = this.gameStateService.getGamePlayers(roomId);
            this.server.to(`game:${roomId}`).emit(GAME_STATE_EVENTS.players, players);
        } catch (error: unknown) {
            this.handleError('Error broadcasting game players', roomId, error);
        }
    }

    broadcastCurrentPlayer(roomId: string): void {
        try {
            const currentPlayer = this.gameStateService.getCurrentPlayer(roomId);
            this.server.to(`game:${roomId}`).emit(GAME_STATE_EVENTS.currentPlayer, currentPlayer);
        } catch (error: unknown) {
            this.handleError('Error broadcasting current player', roomId, error);
        }
    }

    broadcastTurnTimer(roomId: string): void {
        try {
            const timer = this.gameStateService.getTurnTimer(roomId);
            this.server.to(`game:${roomId}`).emit(GAME_STATE_EVENTS.turnTimer, timer);
        } catch (error: unknown) {
            this.handleError('Error broadcasting turn timer', roomId, error);
        }
    }

    broadcastActivePlayerCount(roomId: string): void {
        try {
            const count = this.gameStateService.getActivePlayerCount(roomId);
            this.server.to(`game:${roomId}`).emit(GAME_STATE_EVENTS.activePlayerCount, { count });
        } catch (error: unknown) {
            this.handleError('Error broadcasting active player count', roomId, error);
        }
    }

    broadcastAvailablePositions(roomId: string, playerId: string, positions: GameAvailablePositionsResult): void {
        try {
            const playerSocket = this.server.sockets.sockets.get(playerId);
            if (playerSocket) {
                playerSocket.emit(GAME_STATE_EVENTS.availablePositions, positions);
            }
        } catch (error: unknown) {
            this.handleError('Error broadcasting available positions', roomId, error, playerId);
        }
    }

    broadcastGameEnd(roomId: string): void {
        try {
            this.server.to(`game:${roomId}`).emit(GAME_STATE_EVENTS.ended);
            // Close the room
            this.server.socketsLeave(`game:${roomId}`);
        } catch (error: unknown) {
            this.handleError('Error broadcasting game end', roomId, error);
        }
    }

    private handleError(message: string, roomId: string, error: unknown, playerId?: string): void {
        if (error instanceof Error) {
            this.logger.error(`${message} for room ${roomId}${playerId ? ` player ${playerId}` : ''}: ${error.message}`);
        } else {
            this.logger.error(`${message} for room ${roomId}${playerId ? ` player ${playerId}` : ''}: Unknown error`);
        }
    }
}
