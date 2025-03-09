import { GameStateService } from '@app/services/game/game-state.service';
import { GAME_STATE_EVENTS } from '@common/dto/events/game-state-events';
import {
    AvailablePositionsRequest,
    AvailablePositionsResult,
    PLAYER_ACTION_EVENTS,
    PlayerMoveRequest,
    PlayerMoveResult,
} from '@common/dto/events/player-action-events';
import { Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

interface PlayerActionRequestPayload<T> {
    readonly roomId: string;
    readonly request: T;
}

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerGateway.name);

    constructor(private readonly gameStateService: GameStateService) {}

    @SubscribeMessage(PLAYER_ACTION_EVENTS.move)
    movePlayer(socket: Socket, data: PlayerActionRequestPayload<PlayerMoveRequest>): PlayerMoveResult {
        try {
            const { roomId, request } = data;
            const playerId = socket.id;

            this.logger.log(`Player ${playerId} requesting move to ${JSON.stringify(request.newPosition)} in room ${roomId}`);

            const result = this.gameStateService.movePlayer(roomId, playerId, request.newPosition);

            if (result.success) {
                // Broadcast updated player info to all players in the room
                this.broadcastPlayersUpdate(roomId);
            }

            return result;
        } catch (error: unknown) {
            this.handleError('Error moving player', error);
            return { success: false };
        }
    }

    @SubscribeMessage(PLAYER_ACTION_EVENTS.getAvailablePositions)
    getAvailablePositions(socket: Socket, data: PlayerActionRequestPayload<AvailablePositionsRequest>): AvailablePositionsResult {
        try {
            const { roomId, request } = data;
            const playerId = socket.id;

            this.logger.log(`Player ${playerId} requesting available positions from ${JSON.stringify(request.currentPosition)} in room ${roomId}`);

            const availablePositions = this.gameStateService.calculateAvailablePositions(roomId, request.currentPosition);
            const result = this.gameStateService.setAvailablePositions(roomId, playerId, availablePositions);

            return result;
        } catch (error: unknown) {
            this.handleError('Error getting available positions', error);
            return { availablePositions: [] };
        }
    }

    @SubscribeMessage(PLAYER_ACTION_EVENTS.endTurn)
    endTurn(socket: Socket, roomId: string): boolean {
        try {
            const playerId = socket.id;
            const gameState = this.gameStateService.getGameState(roomId);

            if (gameState.currentPlayerId !== playerId) {
                this.logger.warn(`Player ${playerId} attempted to end turn when it's not their turn`);
                return false;
            }

            const success = this.gameStateService.endTurn(roomId);

            if (success) {
                // Broadcast updated game state
                this.broadcastGameStateUpdates(roomId);
            }

            return success;
        } catch (error: unknown) {
            this.handleError('Error ending turn', error);
            return false;
        }
    }

    @SubscribeMessage(PLAYER_ACTION_EVENTS.abandon)
    abandonGame(socket: Socket, roomId: string): boolean {
        try {
            const playerId = socket.id;

            const success = this.gameStateService.abandonGame(roomId, playerId);

            if (success) {
                // Broadcast updated game state
                this.broadcastPlayersUpdate(roomId);
                this.broadcastActivePlayerCountUpdate(roomId);

                // If it was this player's turn, also broadcast current player update
                const gameState = this.gameStateService.getGameState(roomId);
                if (gameState.currentPlayerId !== playerId) {
                    this.broadcastCurrentPlayerUpdate(roomId);
                }
            }

            return success;
        } catch (error: unknown) {
            this.handleError('Error abandoning game', error);
            return false;
        }
    }

    afterInit() {
        this.logger.log('Player Gateway initialized');
    }

    handleConnection(socket: Socket) {
        this.logger.log(`Client connected to player gateway: ${socket.id}`);
    }

    handleDisconnect(socket: Socket) {
        this.logger.log(`Client disconnected from player gateway: ${socket.id}`);

        // When a player disconnects, we might want to mark them as abandoned
        // in all games they're participating in
        // This would require tracking which games each player is in
        // (not implemented in this example)
    }

    private broadcastPlayersUpdate(roomId: string): void {
        try {
            const players = this.gameStateService.getGamePlayers(roomId);
            this.server.to(`game:${roomId}`).emit(GAME_STATE_EVENTS.players, players);
        } catch (error: unknown) {
            this.handleError(`Error broadcasting player update for room ${roomId}`, error);
        }
    }

    private broadcastCurrentPlayerUpdate(roomId: string): void {
        try {
            const currentPlayer = this.gameStateService.getCurrentPlayer(roomId);
            this.server.to(`game:${roomId}`).emit(GAME_STATE_EVENTS.currentPlayer, currentPlayer);
        } catch (error: unknown) {
            this.handleError(`Error broadcasting current player update for room ${roomId}`, error);
        }
    }

    private broadcastActivePlayerCountUpdate(roomId: string): void {
        try {
            const count = this.gameStateService.getActivePlayerCount(roomId);
            this.server.to(`game:${roomId}`).emit(GAME_STATE_EVENTS.activePlayerCount, { count });
        } catch (error: unknown) {
            this.handleError(`Error broadcasting active player count update for room ${roomId}`, error);
        }
    }

    private broadcastGameStateUpdates(roomId: string): void {
        this.broadcastPlayersUpdate(roomId);
        this.broadcastCurrentPlayerUpdate(roomId);
        this.broadcastTurnTimerUpdate(roomId);
    }

    private broadcastTurnTimerUpdate(roomId: string): void {
        try {
            const timer = this.gameStateService.getTurnTimer(roomId);
            this.server.to(`game:${roomId}`).emit(GAME_STATE_EVENTS.turnTimer, timer);
        } catch (error: unknown) {
            this.handleError(`Error broadcasting turn timer update for room ${roomId}`, error);
        }
    }

    private handleError(message: string, error: unknown): void {
        if (error instanceof Error) {
            this.logger.error(`${message}: ${error.message}`);
        } else {
            this.logger.error(`${message}: Unknown error`);
        }
    }
}
