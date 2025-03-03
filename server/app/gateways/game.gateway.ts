import { GameSessionService } from '@app/services/game-session.service';
import { GameService } from '@app/services/game.service';
import { Character } from '@app/shared/interfaces/player.interface';
import { Position } from '@common/interfaces/position.interface';
import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

const ACCESS_CODE_BASE = 36;
const ACCESS_CODE_LENGTH = 6;

interface PlayerData {
    name: string;
    character: Character;
}

@Injectable()
@WebSocketGateway({ cors: true })
export class GameGateway {
    @WebSocketServer() private readonly server: Server;

    constructor(
        private readonly gameService: GameService,
        private readonly sessionService: GameSessionService,
    ) {}

    @SubscribeMessage('createGame')
    async handleCreateGame(@ConnectedSocket() client: Socket, @MessageBody() data: { gameId: string; playerData: PlayerData }) {
        const game = await this.gameService.getGame(data.gameId);
        if (!game) {
            client.emit('error', { message: 'Game not found' });
            return;
        }

        const accessCode = Math.random().toString(ACCESS_CODE_BASE).substring(2, ACCESS_CODE_LENGTH).toUpperCase();
        const session = this.sessionService.initSession(data.gameId, data.playerData.name, data.playerData.character, accessCode, {
            items: game.items,
            size: {
                rows: game.tiles.length,
                cols: game.tiles[0]?.length || 0,
            },
        });
        const admin = session.players[0];

        this.sessionService.setPlayerSocket(admin.id, client.id);
        client.join(session.accessCode);

        client.emit('gameCreated', {
            accessCode: session.accessCode,
            gameId: data.gameId,
            player: admin,
            session,
            gameData: game,
        });
    }

    @SubscribeMessage('joinGame')
    async handleJoinGame(@ConnectedSocket() client: Socket, @MessageBody() data: { accessCode: string; playerData: PlayerData }) {
        const session = this.sessionService.getSession(data.accessCode);
        if (!session) {
            client.emit('error', { message: 'Invalid access code' });
            return;
        }

        const game = await this.gameService.getGame(session.gameId);
        if (!game) {
            client.emit('error', { message: 'Game not found' });
            return;
        }

        const player = await this.sessionService.addPlayer(data.accessCode, data.playerData);
        if (!player) {
            client.emit('error', { message: 'Cannot join game - session full or game already started' });
            return;
        }

        this.sessionService.setPlayerSocket(player.id, client.id);
        client.join(data.accessCode);

        // Send game state to the new player
        client.emit('gameJoined', {
            accessCode: data.accessCode,
            gameId: session.gameId,
            player,
            session,
            gameData: game,
        });

        // Notify others in the session
        client.to(data.accessCode).emit('playerJoined', {
            player,
            players: session.players,
        });
    }

    @SubscribeMessage('startGame')
    handleStartGame(@ConnectedSocket() client: Socket, @MessageBody() data: { accessCode: string; adminId: string }) {
        const success = this.sessionService.startGame(data.accessCode, data.adminId);
        if (success) {
            const session = this.sessionService.getSession(data.accessCode);
            this.server.to(data.accessCode).emit('gameStarted', { session });
        }
    }

    @SubscribeMessage('leaveGame')
    handleLeaveGame(@ConnectedSocket() client: Socket, @MessageBody() data: { accessCode: string; playerId: string }) {
        this.sessionService.removePlayer(data.accessCode, data.playerId);
        client.leave(data.accessCode);

        const session = this.sessionService.getSession(data.accessCode);
        if (session) {
            this.server.to(data.accessCode).emit('playerLeft', {
                playerId: data.playerId,
                players: session.players,
                state: session.state,
                newAdminId: session.adminId, // In case admin changed
            });
        }
    }

    @SubscribeMessage('move')
    handleMove(@ConnectedSocket() client: Socket, @MessageBody() data: { accessCode: string; playerId: string; targetPosition: Position }) {
        const success = this.sessionService.movePlayer(data.accessCode, data.playerId, data.targetPosition);
        if (success) {
            const session = this.sessionService.getSession(data.accessCode);
            const player = session.players.find((p) => p.id === data.playerId);

            this.server.to(data.accessCode).emit('playerMoved', {
                playerId: data.playerId,
                newPosition: player.currentPosition,
                movementPointsLeft: player.movementPoints,
            });
        }
    }

    handleDisconnect(client: Socket) {
        const playerInfo = this.sessionService.getPlayerBySocket(client.id);
        if (playerInfo) {
            this.handleLeaveGame(client, { accessCode: playerInfo.accessCode, playerId: playerInfo.player.id });
        }
    }
}
